import { NextResponse, type NextRequest } from "next/server";
import { AI_RESCORE_COOLDOWN_MS, mimeFor, aiContext, aiFailure, downloadResume, jsonError, takeAiQuota, UNFILED_ROLE } from "@/lib/ai/route-helpers";
import { screenResume } from "@/lib/ai/screen";

/**
 * Re-screen an existing candidate's CV against every open role. The score is
 * for the role they're in; the full match list lets the UI suggest a better one.
 */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await aiContext();
  if ("error" in ctx) return ctx.error;
  const { supabase, user } = ctx;
  const { id } = await params;

  const { data: candidate, error } = await supabase
    .from("candidates")
    .select("id,job_id,role,name,email,location,experience,resume_path,resume_name,ai_scored_at")
    .eq("id", id)
    .single();
  if (error || !candidate) return jsonError("not_found", 404);
  if (!candidate.resume_path) return jsonError("no_resume", 409);
  const mime = mimeFor(candidate.resume_name || candidate.resume_path);
  if (!mime) return jsonError("unsupported_file", 422);
  // Always include the role they are in, even when it is a sample one.
  const current = ctx.allJobs.find((j) => j.id === candidate.job_id);
  const jobs = !current || ctx.jobs.some((j) => j.id === current.id) ? ctx.jobs : [...ctx.jobs, current];
  if (jobs.length === 0) return jsonError("no_open_roles", 409);
  if (candidate.ai_scored_at && Date.now() - new Date(candidate.ai_scored_at).getTime() < AI_RESCORE_COOLDOWN_MS) {
    return jsonError("ai_cooldown", 429);
  }

  try {
    if (!(await takeAiQuota(user.id))) return jsonError("ai_daily_limit", 429);
    const file = await downloadResume(supabase, candidate.resume_path);
    const result = await screenResume(file, mime, jobs);
    const unfiled = !candidate.job_id && candidate.role === UNFILED_ROLE;
    const own = unfiled ? result.matches[0] : result.matches.find((m) => m.job_id === candidate.job_id);
    const filed = unfiled ? { job_id: own?.job_id, role: jobs.find((j) => j.id === own?.job_id)?.title, name: result.candidate.name || candidate.name } : {};

    const { data, error: updateError } = await supabase
      .from("candidates")
      .update({
        // Their role may be closed and so not scored: keep the old score, still save the other matches.
        ...(own ? { score: own.score, ai_status: "done" } : {}),
        ...filed,
        summary: result.summary,
        skills: result.skills,
        email: candidate.email || result.candidate.email,
        location: candidate.location || result.candidate.location,
        experience: candidate.experience || result.candidate.experience,
        ai_scored_at: new Date().toISOString(),
        ai_matches: result.matches,
      })
      .eq("id", id)
      .select()
      .single();
    if (updateError) return jsonError("db_error", 500, updateError.message);
    return NextResponse.json({ candidate: data });
  } catch (e) {
    return aiFailure(e);
  }
}
