import { NextResponse, type NextRequest } from "next/server";
import { mimeFor, aiContext, aiFailure, downloadResume, jsonError } from "@/lib/ai/route-helpers";
import { screenResume } from "@/lib/ai/screen";

/**
 * Re-screen an existing candidate's CV against every open role. The score is
 * for the role they're in; the full match list lets the UI suggest a better one.
 */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await aiContext();
  if ("error" in ctx) return ctx.error;
  const { supabase, jobs } = ctx;
  const { id } = await params;

  const { data: candidate, error } = await supabase
    .from("candidates")
    .select("id,job_id,email,location,experience,resume_path,resume_name")
    .eq("id", id)
    .single();
  if (error || !candidate) return jsonError("not_found", 404);
  if (!candidate.resume_path) return jsonError("no_resume", 409);
  const mime = mimeFor(candidate.resume_name || candidate.resume_path);
  if (!mime) return jsonError("unsupported_file", 422);
  if (jobs.length === 0) return jsonError("no_open_roles", 409);

  try {
    const file = await downloadResume(supabase, candidate.resume_path);
    const result = await screenResume(file, mime, jobs);
    const own = result.matches.find((m) => m.job_id === candidate.job_id) ?? result.matches[0];

    const { data, error: updateError } = await supabase
      .from("candidates")
      .update({
        score: own?.score ?? 0,
        summary: result.summary,
        skills: result.skills,
        email: candidate.email || result.candidate.email,
        location: candidate.location || result.candidate.location,
        experience: candidate.experience || result.candidate.experience,
        ai_status: "done",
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
