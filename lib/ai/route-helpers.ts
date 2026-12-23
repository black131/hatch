import { NextResponse } from "next/server";
import { ApiError } from "@google/genai";
import type { L } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { AiError, DOCX_MIME, PDF_MIME, errorStatus, isAiConfigured, type ScreeningJob } from "@/lib/ai/screen";

/** Shared plumbing for the AI route handlers: auth, open roles, CV download. */

export const jsonError = (error: string, status: number, detail?: string) =>
  NextResponse.json({ error, detail }, { status });

const tr = (v: L | null | undefined) => v?.tr || v?.en || "";

export async function aiContext() {
  if (!isAiConfigured()) return { error: jsonError("ai_not_configured", 503) } as const;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: jsonError("unauthorized", 401) } as const;

  const { data: jobRows, error } = await supabase
    .from("jobs")
    .select("id,title,dept,location,requirements,status")
    .neq("status", "closed");
  if (error) return { error: jsonError("db_error", 500, error.message) } as const;

  const jobs: ScreeningJob[] = (jobRows ?? []).map((j) => ({
    id: j.id,
    title: j.title,
    dept: tr(j.dept as L),
    location: tr(j.location as L),
    requirements: j.requirements ?? "",
  }));
  return { supabase, user, jobs } as const;
}

export function mimeFor(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return PDF_MIME;
  if (lower.endsWith(".docx")) return DOCX_MIME;
  return null;
}

export async function downloadResume(supabase: Awaited<ReturnType<typeof createClient>>, path: string) {
  const { data, error } = await supabase.storage.from("resumes").download(path);
  if (error || !data) throw new Error(error?.message ?? "download_failed");
  return Buffer.from(await data.arrayBuffer());
}

/**
 * Daily AI screening cap per account, so a runaway upload or a billing-free
 * Gemini key can't be burned through. Counts CVs scored since midnight in
 * Turkey (UTC+3). Override with AI_DAILY_LIMIT.
 */
export const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 40;
/** A CV that was just scored can't be re-scored for this long. */
export const AI_RESCORE_COOLDOWN_MS = 5 * 60_000;

function startOfTurkeyDay() {
  const turkeyNow = new Date(Date.now() + 3 * 3600_000);
  turkeyNow.setUTCHours(0, 0, 0, 0);
  return new Date(turkeyNow.getTime() - 3 * 3600_000).toISOString();
}

/** True while the account still has screenings left today. `db` must be able to read the owner's candidates. */
export async function hasAiQuota(db: { from: Awaited<ReturnType<typeof createClient>>["from"] }, ownerId: string) {
  const { count } = await db
    .from("candidates")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", ownerId)
    .gte("ai_scored_at", startOfTurkeyDay());
  return (count ?? 0) < AI_DAILY_LIMIT;
}

/** Map a thrown error to a response the client can show. */
export function aiFailure(e: unknown) {
  const status = errorStatus(e);
  if (e instanceof ApiError || status !== undefined) {
    const message = e instanceof Error ? e.message : String(e);
    if ((status === 400 && /api key/i.test(message)) || status === 401 || status === 403) return jsonError("ai_auth", 502);
    if (status === 429 || status === 503) return jsonError("ai_rate_limited", 503);
    return jsonError("ai_error", 502, message);
  }
  if (e instanceof AiError) {
    if (e.message === "unsupported_file" || e.message === "empty_resume") return jsonError(e.message, 422);
    return jsonError("ai_refused", 422, e.message);
  }
  return jsonError("server_error", 500, e instanceof Error ? e.message : String(e));
}
