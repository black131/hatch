import { NextResponse, type NextRequest } from "next/server";
import { isTransient, screenResume, type Screening } from "@/lib/ai/screen";
import { aiContext, aiFailure, jsonError, mimeFor, takeAiQuota, UNFILED_ROLE } from "@/lib/ai/route-helpers";
import { createAdminClient } from "@/lib/supabase/admin";
import { log, ownsPath, readResume } from "@/lib/people/store";

/**
 * Create a candidate from an uploaded CV: Gemini reads it, picks the best
 * matching open role by its criteria, and the candidate lands in that role's
 * Applied stage with the AI score, summary and skill breakdown. When the AI is
 * busy or out of quota the CV is still saved, unscored, to be scored later.
 */
export async function POST(request: NextRequest) {
  const ctx = await aiContext();
  if ("error" in ctx) return ctx.error;
  const { user, jobs } = ctx;
  const db = createAdminClient();

  const body = (await request.json().catch(() => null)) as { path?: string; fileName?: string; source?: string } | null;
  const path = body?.path ?? "";
  const fileName = (body?.fileName ?? "").slice(0, 200);
  if (!ownsPath(user.id, path)) return jsonError("forbidden", 403);
  const mime = mimeFor(fileName || path);
  if (!mime) return jsonError("unsupported_file", 422);
  if (jobs.length === 0) return jsonError("no_open_roles", 409);

  const source = ["careers", "linkedin", "kariyernet", "referral", "inbound", "agency", "other"].includes(body?.source ?? "") ? body!.source! : "inbound";

  try {
    const file = await readResume(user.id, path);
    const fallbackName = fileName.replace(/\.(pdf|docx)$/i, "");
    let result: Screening | null = null;
    if (await takeAiQuota(user.id)) {
      try {
        result = await screenResume(file, mime, jobs);
      } catch (e) {
        if (!isTransient(e)) throw e;
      }
    }
    if (!result) {
      const { data, error } = await db
        .from("candidates")
        .insert({
          owner_id: user.id,
          name: fallbackName || "CV",
          email: "",
          role: UNFILED_ROLE,
          stage: "applied",
          score: 0,
          source,
          resume_path: path,
          resume_name: fileName || path.split("/").pop(),
          ai_status: "error",
        })
        .select()
        .single();
      if (error) return jsonError("db_error", 500);
      await log(user.id, "create", data.id);
      return NextResponse.json({ candidate: data });
    }
    const best = result.matches[0];
    const job = jobs.find((j) => j.id === best?.job_id) ?? jobs[0];

    if (result.candidate.email) {
      const { data: same } = await db
        .from("candidates")
        .select("name")
        .eq("owner_id", user.id)
        .eq("job_id", job.id)
        .ilike("email", result.candidate.email.replace(/[\\%_]/g, "\\$&"))
        .limit(1);
      if (same?.length) return jsonError("duplicate_candidate", 409, same[0].name);
    }

    const { data, error } = await db
      .from("candidates")
      .insert({
        owner_id: user.id,
        job_id: job.id,
        name: result.candidate.name || fallbackName,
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
    if (error) return jsonError("db_error", 500);
    await log(user.id, "ai_screen", data.id);
    return NextResponse.json({ candidate: data });
  } catch (e) {
    return aiFailure(e);
  }
}
