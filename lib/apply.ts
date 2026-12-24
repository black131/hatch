import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sampleStamp } from "@/lib/careers";
import { applicationCounts } from "@/lib/people/store";

/** Applications one company can receive per rolling day: a flood stops here instead of filling the storage. */
const APPLY_DAILY_LIMIT = Number(process.env.APPLY_DAILY_LIMIT) || 100;
export const MAX_CV_BYTES = 4 * 1024 * 1024;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Best-effort burst limit per IP (per server instance).
const recent = new Map<string, number[]>();
export function rateLimited(kind: "apply" | "cv", headers: Headers) {
  const key = `${kind} ${headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"}`;
  const now = Date.now();
  const hits = (recent.get(key) ?? []).filter((t) => now - t < 10 * 60_000);
  hits.push(now);
  recent.set(key, hits);
  return hits.length > 8;
}

/** The open role someone applies to, or the reason they can't. */
export async function openRole(slug: string, jobId: string, email: string) {
  const db = createAdminClient();
  const { data: company } = await db.from("company_profiles").select("owner_id,name").eq("slug", slug).maybeSingle();
  if (!company) return { error: "not_found", status: 404 } as const;
  const owner = company.owner_id as string;

  const { data: job } = await db.from("jobs").select("id,title,status,created_at").eq("id", jobId).eq("owner_id", owner).in("status", ["open", "interviewing"]).maybeSingle();
  const samples = await sampleStamp(owner);
  if (!job || job.created_at === samples) return { error: "job_closed", status: 404 } as const;

  const counts = await applicationCounts(owner, job.id, email, new Date(Date.now() - 24 * 3600_000).toISOString()).catch((e) => {
    console.error("[apply]", (e as { message?: string })?.message ?? e);
    return null;
  });
  if (!counts) return { error: "server_error", status: 502 } as const;
  if (counts.received >= APPLY_DAILY_LIMIT) return { error: "company_full", status: 429 } as const;
  if (counts.same > 0) return { error: "duplicate", status: 409 } as const;
  return { owner, job, samples } as const;
}
