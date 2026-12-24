import { createHash } from "node:crypto";
import { after, NextResponse, type NextRequest } from "next/server";
import type { L } from "@/lib/i18n/config";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { takePublicAiQuota } from "@/lib/ai/route-helpers";
import { sampleStamp } from "@/lib/careers";
import { webUrl } from "@/lib/links";
import { DOCX_MIME, PDF_MIME, isAiConfigured, screenResume } from "@/lib/ai/screen";

/**
 * Public job application from the careers page (no sign-in). Creates the
 * candidate in the role owner's workspace, stores the CV in their private
 * folder and — after responding — has Gemini screen it against the open roles.
 */

const SOURCES = new Set(["careers", "linkedin", "kariyernet", "referral", "inbound", "agency", "other"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Vercel rejects request bodies over about 4.5 MB before this code runs. Keep in step with careers-ui.tsx.
/** Applications one company can receive per rolling day: a flood stops here instead of filling the storage. */
const APPLY_DAILY_LIMIT = Number(process.env.APPLY_DAILY_LIMIT) || 100;
const MAX_BYTES = 4 * 1024 * 1024;

// Best-effort burst limit per IP (per server instance).
const recent = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > 8;
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const text = (f: FormData, key: string, max: number) => String(f.get(key) ?? "").trim().slice(0, max);
const safeName = (name: string) => name.normalize("NFKD").replace(/[^\w.-]+/g, "_").replace(/_+/g, "_").slice(-120);
const tr = (v: L | null | undefined) => v?.tr || v?.en || "";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return fail("not_configured", 503);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) return fail("too_many", 429);

  const form = await request.formData().catch(() => null);
  if (!form) return fail("bad_request", 400);
  // Honeypot: real people never fill this hidden field.
  if (text(form, "company_website", 200)) return NextResponse.json({ ok: true });

  const slug = text(form, "slug", 40);
  const jobId = text(form, "jobId", 40);
  const name = text(form, "name", 80);
  const email = text(form, "email", 120).toLowerCase();
  const phone = text(form, "phone", 30);
  const profile = text(form, "linkedin", 200).replace(/^@/, "");
  // People type a full link, one without https://, or just their profile name.
  const linkedin = webUrl(/^[\p{L}\p{N}-]+$/u.test(profile) ? `linkedin.com/in/${profile}` : profile);
  const note = text(form, "note", 1000);
  const source = SOURCES.has(text(form, "source", 20)) ? text(form, "source", 20) : "careers";
  const cv = form.get("cv");

  if (name.length < 2) return fail("name", 422);
  if (!EMAIL.test(email)) return fail("email", 422);
  if (form.get("consent") !== "on") return fail("consent", 422);
  if (!(cv instanceof File) || cv.size === 0) return fail("cv_missing", 422);
  if (cv.size > MAX_BYTES) return fail("cv_too_large", 422);
  const ext = cv.name.split(".").pop()?.toLowerCase();
  const mime = ext === "pdf" ? PDF_MIME : ext === "docx" ? DOCX_MIME : null;
  if (!mime) return fail("cv_type", 422);
  // The extension is user-supplied; check the file really starts like a PDF or a DOCX (zip).
  const head = Buffer.from(await cv.slice(0, 1024).arrayBuffer());
  const looksRight = mime === PDF_MIME ? head.toString("latin1").includes("%PDF") : head[0] === 0x50 && head[1] === 0x4b;
  if (!looksRight) return fail("cv_type", 422);

  const db = createAdminClient();
  const { data: company } = await db.from("company_profiles").select("owner_id,name").eq("slug", slug).maybeSingle();
  if (!company) return fail("not_found", 404);
  const owner = company.owner_id as string;

  const { data: job } = await db
    .from("jobs")
    .select("id,title,status,created_at")
    .eq("id", jobId)
    .eq("owner_id", owner)
    .in("status", ["open", "interviewing"])
    .maybeSingle();
  const samples = await sampleStamp(owner);
  if (!job || job.created_at === samples) return fail("job_closed", 404);

  const { count: received } = await db
    .from("candidates")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", owner)
    .gte("consent_at", new Date(Date.now() - 24 * 3600_000).toISOString());
  if ((received ?? 0) >= APPLY_DAILY_LIMIT) return fail("company_full", 429);

  const { count } = await db
    .from("candidates")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", owner)
    .eq("job_id", job.id)
    .eq("email", email);
  if ((count ?? 0) > 0) return fail("duplicate", 409);

  const now = new Date().toISOString();
  const { data: candidate, error } = await db
    .from("candidates")
    .insert({
      owner_id: owner,
      job_id: job.id,
      name,
      email,
      phone,
      linkedin,
      role: job.title,
      stage: "applied",
      score: 0,
      source,
      consent_at: now,
      notes: note ? [{ who: `${name} (aday)`, at: now, text: { tr: note, en: note } }] : [],
    })
    .select("id")
    .single();
  if (error || !candidate) return fail("server_error", 500);

  const file = Buffer.from(await cv.arrayBuffer());
  // The content hash lets the app spot the same CV being imported again.
  const hash = createHash("sha256").update(file).digest("hex").slice(0, 16);
  const path = `${owner}/${candidate.id}/${hash}-${Date.now()}-${safeName(cv.name)}`;
  const { error: uploadError } = await db.storage.from("resumes").upload(path, file, { contentType: mime, upsert: false });
  if (uploadError) {
    await db.from("candidates").delete().eq("id", candidate.id);
    return fail("upload_failed", 500);
  }
  await db.from("candidates").update({ resume_path: path, resume_name: cv.name.slice(0, 200) }).eq("id", candidate.id);

  // Over the owner's daily AI cap: keep the application, leave it for a manual re-score tomorrow.
  const aiAllowed = isAiConfigured() && (await takePublicAiQuota(owner).catch(() => false));
  if (isAiConfigured() && !aiAllowed) await db.from("candidates").update({ ai_status: "error" }).eq("id", candidate.id);

  if (aiAllowed) {
    after(async () => {
      const started = Date.now();
      try {
        const { data: jobs } = await db
          .from("jobs")
          .select("id,title,dept,location,requirements,created_at")
          .eq("owner_id", owner)
          .neq("status", "closed");
        const result = await screenResume(
          file,
          mime,
          (jobs ?? []).filter((j) => j.created_at !== samples).map((j) => ({ id: j.id, title: j.title, dept: tr(j.dept as L), location: tr(j.location as L), requirements: j.requirements ?? "" })),
        );
        const own = result.matches.find((m) => m.job_id === job.id);
        // Never save another role's score as this one's.
        if (!own) throw new Error("role_not_scored");
        const { error: saveError } = await db
          .from("candidates")
          .update({
            score: own.score,
            summary: result.summary,
            skills: result.skills,
            location: result.candidate.location,
            experience: result.candidate.experience,
            ai_status: "done",
            ai_scored_at: new Date().toISOString(),
            ai_matches: result.matches,
          })
          .eq("id", candidate.id);
        if (saveError) throw saveError;
        console.info(`[apply] AI screening done for ${candidate.id} in ${Date.now() - started} ms`);
      } catch (e) {
        console.error(`[apply] AI screening failed for ${candidate.id} after ${Date.now() - started} ms:`, e instanceof Error ? e.message : e);
        await db.from("candidates").update({ ai_status: "error" }).eq("id", candidate.id);
      }
    });
  }

  return NextResponse.json({ ok: true });
}
