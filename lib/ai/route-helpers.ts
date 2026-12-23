import { NextResponse } from "next/server";
import { ApiError } from "@google/genai";
import type { L } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { AiError, DOCX_MIME, PDF_MIME, isAiConfigured, type ScreeningJob } from "@/lib/ai/screen";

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

/** Map a thrown error to a response the client can show. */
export function aiFailure(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 400 && /api key/i.test(e.message)) return jsonError("ai_auth", 502);
    if (e.status === 401 || e.status === 403) return jsonError("ai_auth", 502);
    if (e.status === 429) return jsonError("ai_rate_limited", 429);
    return jsonError("ai_error", 502, e.message);
  }
  if (e instanceof AiError) {
    if (e.message === "unsupported_file" || e.message === "empty_resume") return jsonError(e.message, 422);
    return jsonError("ai_refused", 422, e.message);
  }
  return jsonError("server_error", 500, e instanceof Error ? e.message : String(e));
}
