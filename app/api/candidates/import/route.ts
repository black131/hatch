import { NextResponse, type NextRequest } from "next/server";
import { screenResume } from "@/lib/ai/screen";
import { aiContext, aiFailure, downloadResume, hasAiQuota, jsonError, mimeFor } from "@/lib/ai/route-helpers";

/**
 * Create a candidate from an uploaded CV: Gemini reads it, picks the best
 * matching open role by its criteria, and the candidate lands in that role's
 * Applied stage with the AI score, summary and skill breakdown.
 */
export async function POST(request: NextRequest) {
  const ctx = await aiContext();
  if ("error" in ctx) return ctx.error;
  const { supabase, user, jobs } = ctx;

  const body = (await request.json().catch(() => null)) as { path?: string; fileName?: string; source?: string } | null;
  const path = body?.path ?? "";
  const fileName = (body?.fileName ?? "").slice(0, 200);
  if (!path.startsWith(`${user.id}/`)) return jsonError("forbidden", 403);
  const mime = mimeFor(fileName || path);
  if (!mime) return jsonError("unsupported_file", 422);
  if (jobs.length === 0) return jsonError("no_open_roles", 409);
  if (!(await hasAiQuota(supabase, user.id))) return jsonError("ai_daily_limit", 429);

  const source = ["careers", "linkedin", "kariyernet", "referral", "inbound", "agency", "other"].includes(body?.source ?? "") ? body!.source! : "inbound";

  try {
    const file = await downloadResume(supabase, path);
    const result = await screenResume(file, mime, jobs);
    const best = result.matches[0];
    const job = jobs.find((j) => j.id === best?.job_id) ?? jobs[0];

    const { data, error } = await supabase
      .from("candidates")
      .insert({
        job_id: job.id,
        name: result.candidate.name || fileName.replace(/\.(pdf|docx)$/i, ""),
        email: result.candidate.email,
        role: job.title,
        stage: "applied",
        score: best?.score ?? 0,
        source,
        location: result.candidate.location,
        experience: result.candidate.experience,
        summary: result.summary,
        skills: result.skills,
        resume_path: path,
        resume_name: fileName || path.split("/").pop(),
        ai_status: "done",
        ai_scored_at: new Date().toISOString(),
        ai_matches: result.matches,
      })
      .select()
      .single();
    if (error) return jsonError("db_error", 500, error.message);
    return NextResponse.json({ candidate: data });
  } catch (e) {
    return aiFailure(e);
  }
}
