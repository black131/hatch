import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, withAccount } from "@/lib/people/api";
import { getCandidate, ownsPath, removeResumes, resumeInUse, resumePath, resumeUploadUrl } from "@/lib/people/store";

const Upload = z.object({ candidateId: z.string().uuid().nullable(), hash: z.string().regex(/^[0-9a-f]{16}$/), ext: z.enum(["pdf", "docx"]) });

/** A one-off address the browser may upload one CV to. The server picks the path. */
export async function POST(request: NextRequest) {
  return withAccount(async ({ user }) => {
    const parsed = Upload.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("bad_request", 400);
    const { candidateId, hash, ext } = parsed.data;
    if (candidateId && !(await getCandidate(user.id, candidateId))) return fail("not_found", 404);
    const path = resumePath(user.id, candidateId ?? "inbox", hash, ext);
    return NextResponse.json({ path, ...(await resumeUploadUrl(path)) });
  });
}

/** Drop an upload that didn't become a candidate. Files in use can't be removed here. */
export async function DELETE(request: NextRequest) {
  return withAccount(async ({ user }) => {
    const parsed = z.object({ path: z.string().max(300) }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("bad_request", 400);
    if (!ownsPath(user.id, parsed.data.path)) return fail("forbidden", 403);
    if (await resumeInUse(user.id, parsed.data.path)) return fail("in_use", 409);
    await removeResumes(user.id, [parsed.data.path]);
    return NextResponse.json({ ok: true });
  });
}
