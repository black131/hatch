import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, ownJob, withAccount } from "@/lib/people/api";
import { deleteCandidates, getMany, insertCandidate, log, recentApplications } from "@/lib/people/store";

const Ids = z.array(z.string().uuid()).min(1).max(1000);
const text = (max: number) => z.string().trim().max(max);
const New = z.object({
  jobId: z.string().uuid().nullable(),
  name: text(200).min(1),
  email: text(200),
  score: z.number().int().min(0).max(100),
  source: z.enum(["careers", "linkedin", "kariyernet", "referral", "inbound", "agency", "other"]),
  location: text(200),
  experience: text(200),
  summary: text(4000),
});

/** ?ids=… → those rows in full; otherwise the short list the open app polls for new applications. */
export async function GET(request: NextRequest) {
  return withAccount(async ({ user }) => {
    const raw = request.nextUrl.searchParams.get("ids");
    if (raw === null) return NextResponse.json({ recent: await recentApplications(user.id) });
    const ids = Ids.safeParse(raw.split(","));
    if (!ids.success) return fail("bad_request", 400);
    return NextResponse.json({ candidates: await getMany(user.id, ids.data) });
  });
}

export async function POST(request: NextRequest) {
  return withAccount(async ({ user, main }) => {
    const parsed = New.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("bad_request", 400);
    const { jobId, summary, ...rest } = parsed.data;
    const job = jobId ? await ownJob(main, jobId) : null;
    if (jobId && !job) return fail("job_not_found", 404);
    const candidate = await insertCandidate(user.id, { ...rest, job_id: job?.id ?? null, role: job?.title ?? "", stage: "applied", summary: { tr: summary, en: summary } });
    await log(user.id, "create", candidate.id);
    return NextResponse.json({ candidate });
  });
}

export async function DELETE(request: NextRequest) {
  return withAccount(async ({ user }) => {
    const parsed = z.object({ ids: Ids }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("bad_request", 400);
    const deleted: string[] = [];
    for (let i = 0; i < parsed.data.ids.length; i += 100) deleted.push(...(await deleteCandidates(user.id, parsed.data.ids.slice(i, i + 100))));
    await Promise.all(deleted.map((id) => log(user.id, "delete", id)));
    return NextResponse.json({ deleted });
  });
}
