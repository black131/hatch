import { createHash } from "node:crypto";
import { after, NextResponse, type NextRequest } from "next/server";
import type { L } from "@/lib/i18n/config";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { insertCandidate, log } from "@/lib/people/store";
import { takePublicAiQuota } from "@/lib/ai/route-helpers";
import { EMAIL, MAX_CV_BYTES, openRole, rateLimited } from "@/lib/apply";
import { checkApplyTicket, cvStoreFor, externalInfo, externalRemove, isExternal } from "@/lib/cv-store";
import { webUrl } from "@/lib/links";
import { DOCX_MIME, PDF_MIME, screenResume } from "@/lib/ai/screen";
import { isPublicAiOn } from "@/lib/ai/public";

/**
 * Public job application from the careers page (no sign-in). Creates the
 * candidate in the role owner's workspace, stores the CV in their private
 * folder and — after responding — has Gemini screen it against the open roles,
 * but only when public AI screening is on and the applicant agreed to it.
 */

const SOURCES = new Set(["careers", "linkedin", "kariyernet", "referral", "inbound", "agency", "other"]);

const CERTS: Record<string, string> = {
  a: "A sınıfı iş güvenliği uzmanı",
  b: "B sınıfı iş güvenliği uzmanı",
  c: "C sınıfı iş güvenliği uzmanı",
  hekim: "İşyeri hekimi",
  dsp: "Diğer sağlık personeli",
  yok: "Belgesi yok",
};

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const text = (f: FormData, key: string, max: number) => String(f.get(key) ?? "").trim().slice(0, max);
const tr = (v: L | null | undefined) => v?.tr || v?.en || "";

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return fail("not_configured", 503);
  if (rateLimited("apply", request.headers)) return fail("too_many", 429);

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
  // Companies with their own server: the CV was uploaded there already, only its path comes here, and the record goes there too.
  const cvPath = text(form, "cv_path", 200);
  if (cvPath) return applyWithExternalCv();
  if (!(cv instanceof File) || cv.size === 0) return fail("cv_missing", 422);
  if (cv.size > MAX_CV_BYTES) return fail("cv_too_large", 422);
  const ext = cv.name.split(".").pop()?.toLowerCase();
  const mime = ext === "pdf" ? PDF_MIME : ext === "docx" ? DOCX_MIME : null;
  if (!mime) return fail("cv_type", 422);
  // The extension is user-supplied; check the file really starts like a PDF or a DOCX (zip).
  const head = Buffer.from(await cv.slice(0, 1024).arrayBuffer());
  const looksRight = mime === PDF_MIME ? head.toString("latin1").includes("%PDF") : head[0] === 0x50 && head[1] === 0x4b;
  if (!looksRight) return fail("cv_type", 422);

  const db = createAdminClient();
  const role = await openRole(slug, jobId, email);
  if ("error" in role) return fail(role.error as string, role.status as number);
  const { owner, job, samples } = role;
  // Never let this company's CVs land in Supabase, whatever the browser sends.
  if (cvStoreFor(owner)) return fail("cv_missing", 422);

  const now = new Date().toISOString();
  const aiConsent = isPublicAiOn() && form.get("ai_consent") === "on";
  const notes = [
    ...(note ? [{ who: `${name} (aday)`, at: now, text: { tr: note, en: note } }] : []),
    ...(aiConsent ? [{ who: `${name} (aday)`, at: now, aiConsent: true, text: { tr: "CV'sinin yapay zekâ ile ön değerlendirilmesine açık rıza verdi.", en: "Gave explicit consent to an AI pre-assessment of their CV." } }] : []),
  ];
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
      notes,
    })
    .select("id")
    .single();
  if (error || !candidate) return fail("server_error", 500);

  const file = Buffer.from(await cv.arrayBuffer());
  // The content hash lets the app spot the same CV being imported again. The path never carries the person's name.
  const hash = createHash("sha256").update(file).digest("hex").slice(0, 16);
  const path = `${owner}/${candidate.id}/${hash}-${Date.now()}.${ext}`;
  const { error: uploadError } = await db.storage.from("resumes").upload(path, file, { contentType: mime, upsert: false });
  if (uploadError) {
    await db.from("candidates").delete().eq("id", candidate.id);
    return fail("upload_failed", 500);
  }
  await db.from("candidates").update({ resume_path: path, resume_name: cv.name.slice(0, 200) }).eq("id", candidate.id);
  await log(owner, "apply", candidate.id, null);

  // Over the owner's daily AI cap: keep the application, leave it for a manual re-score tomorrow.
  const aiAllowed = aiConsent && (await takePublicAiQuota(owner).catch(() => false));
  if (aiConsent && !aiAllowed) await db.from("candidates").update({ ai_status: "error" }).eq("id", candidate.id);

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
        await log(owner, "ai_screen", candidate.id, null);
        console.info(`[apply] AI screening done for ${candidate.id} in ${Date.now() - started} ms`);
      } catch (e) {
        console.error(`[apply] AI screening failed for ${candidate.id} after ${Date.now() - started} ms:`, e instanceof Error ? e.message : e);
        await db.from("candidates").update({ ai_status: "error" }).eq("id", candidate.id);
      }
    });
  }

  return NextResponse.json({ ok: true });

  async function applyWithExternalCv() {
    const role = await openRole(slug, jobId, email);
    if ("error" in role) return fail(role.error as string, role.status as number);
    const { owner, job } = role;
    const store = cvStoreFor(owner);
    const [pathOwner, id] = cvPath.split("/");
    if (!store || pathOwner !== owner || !isExternal(cvPath) || !checkApplyTicket(store, cvPath, job.id, text(form!, "cv_ticket", 120))) return fail("cv_missing", 422);
    try {
      const info = await externalInfo(cvPath);
      if (!info.var) return fail("cv_missing", 422);
      if (info.boyut > MAX_CV_BYTES) {
        await externalRemove([cvPath]);
        return fail("cv_too_large", 422);
      }
    } catch (e) {
      console.error("[apply]", e instanceof Error ? e.message : e);
      return fail("upload_failed", 502);
    }
    const now = new Date().toISOString();
    const cert = store.osgb ? CERTS[text(form!, "belge", 10)] : undefined;
    try {
      await insertCandidate(owner, {
        id, // the upload address was made for this id, so one upload can become only one candidate
        job_id: job.id,
        name,
        email,
        phone,
        linkedin,
        role: job.title,
        source,
        experience: cert ? `Belge: ${cert}` : "",
        consent_at: now,
        notes: note ? [{ who: `${name} (aday)`, at: now, text: { tr: note, en: note } }] : [],
        resume_path: cvPath,
        // The file name often carries more than needed; the company's server names the download itself.
        resume_name: `CV.${cvPath.split(".").pop()}`,
      });
    } catch (e) {
      if ((e as { code?: string }).code === "23505") return fail("duplicate", 409);
      console.error("[apply]", (e as { message?: string }).message ?? e);
      return fail("server_error", 502);
    }
    await log(owner, "apply", id, null);
    return NextResponse.json({ ok: true });
  }
}
