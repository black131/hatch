import { NextResponse, type NextRequest } from "next/server";
import { AI_RESCORE_COOLDOWN_MS, mimeFor, aiContext, aiFailure, downloadResume, hasAiQuota, jsonError } from "@/lib/ai/route-helpers";
import { screenResume } from "@/lib/ai/screen";

/**
 * Re-screen an existing candidate's CV against every open role. The score is
 * for the role they're in; the full match list lets the UI suggest a better one.
 */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await aiContext();
  if ("error" in ctx) return ctx.error;
  const { supabase, user, jobs } = ctx;
  const { id } = await params;

  const { data: candidate, error } = await supabase
    .from("candidates")
    .select("id,job_id,email,location,experience,resume_path,resume_name,ai_scored_at")
    .eq("id", id)
    .single();
  if (error || !candidate) return jsonError("not_found", 404);
  if (!candidate.resume_path) return jsonError("no_resume", 409);
  const mime = mimeFor(candidate.resume_name || candidate.resume_path);
  if (!mime) return jsonError("unsupported_file", 422);
  if (jobs.length === 0) return jsonError("no_open_roles", 409);
  if (candidate.ai_scored_at && Date.now() - new Date(candidate.ai_scored_at).getTime() < AI_RESCORE_COOLDOWN_MS) {
    return jsonError("ai_cooldown", 429);
  }
  if (!(await hasAiQuota(supabase, user.id))) return jsonError("ai_daily_limit", 429);

  try {
    const file = await downloadResume(supabase, candidate.resume_path);
    const result = await screenResume(file, mime, jobs);
    const own = result.matches.find((m) => m.job_id === candidate.job_id);

    const { data, error: updateError } = await supabase
      .from("candidates")
      .update({
        // Their role may be closed and so not scored: keep the old score, still save the other matches.
        ...(own ? { score: own.score, ai_status: "done" } : {}),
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
