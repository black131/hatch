import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { cvStoreFor, isExternal } from "@/lib/cv-store";
import { fail, withAccount } from "@/lib/people/api";
import { getCandidate, log, removeResumes, resumeDownloadUrl, updateCandidate } from "@/lib/people/store";

type Ctx = { params: Promise<{ id: string }> };
const isId = (id: string) => z.string().uuid().safeParse(id).success;

/** A link to the CV that works for one minute. */
export async function GET(_request: NextRequest, { params }: Ctx) {
  return withAccount(async ({ user }) => {
    const { id } = await params;
    const row = isId(id) ? await getCandidate(user.id, id) : null;
    if (!row?.resume_path) return fail("no_resume", 404);
    const url = await resumeDownloadUrl(row.resume_path, row.resume_name ?? "");
    await log(user.id, "cv_download", id);
    return NextResponse.json({ url });
  });
}

/** Attach a file uploaded through /api/people/uploads, replacing the old one. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  return withAccount(async ({ user }) => {
    const { id } = await params;
    const parsed = z.object({ path: z.string().max(300), name: z.string().max(400) }).safeParse(await request.json().catch(() => null));
    if (!parsed.success || !isId(id)) return fail("bad_request", 400);
    const { path, name } = parsed.data;
    if (!path.startsWith(`${user.id}/${id}/`) || path.split("/").length !== 3) return fail("forbidden", 403);
    if (Boolean(cvStoreFor(user.id)) !== isExternal(path)) return fail("forbidden", 403);
    const before = await getCandidate(user.id, id);
    if (!before) return fail("not_found", 404);
    const candidate = await updateCandidate(user.id, id, { resume_path: path, resume_name: name.slice(0, 200) });
    if (before.resume_path && before.resume_path !== path) await removeResumes(user.id, [before.resume_path]);
    await log(user.id, "cv_upload", id);
    return NextResponse.json({ candidate });
  });
}
