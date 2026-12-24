import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, withAccount } from "@/lib/people/api";
import { getCandidate, insertInterview, log } from "@/lib/people/store";

const New = z.object({
  candidateId: z.string().uuid(),
  startsAt: z.string().max(40).refine((s) => !Number.isNaN(Date.parse(s))),
  durationMin: z.number().int().min(10).max(480),
  mode: z.enum(["online", "onsite", "phone"]),
  location: z.string().trim().max(500),
  interviewer: z.string().trim().max(200),
  notes: z.string().trim().max(4000),
});

export async function POST(request: NextRequest) {
  return withAccount(async ({ user }) => {
    const parsed = New.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("bad_request", 400);
    const f = parsed.data;
    const candidate = await getCandidate(user.id, f.candidateId);
    if (!candidate) return fail("not_found", 404);
    const interview = await insertInterview(user.id, {
      candidate_id: candidate.id,
      job_id: candidate.job_id,
      starts_at: f.startsAt,
      duration_min: f.durationMin,
      mode: f.mode,
      location: f.location,
      interviewer: f.interviewer,
      notes: f.notes,
    });
    await log(user.id, "interview", candidate.id);
    return NextResponse.json({ interview });
  });
}
