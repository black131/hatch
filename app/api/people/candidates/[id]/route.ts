import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { actorName, fail, ownJob, withAccount } from "@/lib/people/api";
import { getCandidate, log, updateCandidate } from "@/lib/people/store";

/** One change at a time, so the browser never sends (or overwrites) a whole record. */
const Change = z.union([
  z.strictObject({ stage: z.enum(["applied", "screening", "interview", "offer", "hired"]) }),
  z.strictObject({ note: z.string().trim().min(1).max(4000) }),
  z.strictObject({ rejected: z.boolean() }),
  z.strictObject({ jobId: z.string().uuid() }),
]);

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAccount(async ({ user, main }) => {
    const { id } = await params;
    const parsed = Change.safeParse(await request.json().catch(() => null));
    if (!parsed.success || !z.string().uuid().safeParse(id).success) return fail("bad_request", 400);
    const change = parsed.data;
    const current = await getCandidate(user.id, id);
    if (!current) return fail("not_found", 404);

    let patch: Record<string, unknown>;
    if ("stage" in change) patch = { stage: change.stage };
    else if ("rejected" in change) patch = { rejected_at: change.rejected ? new Date().toISOString() : null };
    else if ("note" in change) patch = { notes: [...(current.notes ?? []), { who: actorName(user), at: new Date().toISOString(), text: { tr: change.note, en: change.note } }] };
    else {
      const job = await ownJob(main, change.jobId);
      if (!job) return fail("job_not_found", 404);
      // Carry over the AI score for the new role, when there is one.
      const match = (current.ai_matches as { job_id: string; score: number }[] | null)?.find((m) => m.job_id === job.id);
      patch = { job_id: job.id, role: job.title, ...(match ? { score: match.score } : {}) };
    }
    const candidate = await updateCandidate(user.id, id, patch);
    if (!candidate) return fail("not_found", 404);
    await log(user.id, "update", id);
    return NextResponse.json({ candidate });
  });
}
