"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, Clock, ExternalLink, Loader2, Mail, MapPin, ShieldCheck } from "lucide-react";
import appConfig from "@/app.config";
import { useLang } from "@/components/i18n/language-provider";
import { splitAbout } from "@/lib/contact-line";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { PublicCompany, PublicJob } from "@/lib/careers";

/** Public careers pages: company home, job ad + application form, privacy notice. */

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase("tr-TR"))
    .join("") || "?";

/** Criteria are free text; show "a; b; c" or one-per-line as a list. */
const toList = (text: string) =>
  text
    .split(/\n|;/)
    .map((s) => s.trim().replace(/^[-•*]\s*/, ""))
    .filter(Boolean);

function Shell({ company, children }: { company: PublicCompany; children: React.ReactNode }) {
  const { lang } = useLang();
  const { email } = splitAbout(company.about);
  return (
    <div
      className="min-h-dvh bg-background"
      style={company.brand && ({ "--color-primary": company.brand.color, "--color-ring": company.brand.color, borderTop: `4px solid ${company.brand.accent}` } as React.CSSProperties)}
    >
      <header className="border-b border-border bg-card/70 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4">
          <Link href={`/c/${company.slug}`} className="flex min-w-0 items-center gap-3">
            {company.brand ? (
              // eslint-disable-next-line @next/next/no-img-element -- a small static logo
              <img src={company.brand.logo} alt={company.name} className="h-14 w-auto shrink-0" />
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold text-white" style={{ backgroundImage: "var(--grad-brand)" }}>
                {initials(company.name)}
              </span>
            )}
            <span className="min-w-0">
              {!company.brand && <span className="block truncate font-display text-[17px] font-bold tracking-tight">{company.name}</span>}
              <span className="block text-xs text-muted-foreground">{lang === "tr" ? "Kariyer" : "Careers"}</span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            {company.website && (
              <a href={company.website} target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground sm:inline-flex">
                {company.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <LanguageToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10">{children}</main>
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        <p className="font-medium text-foreground/80">{company.name}</p>
        <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {email && (
            <a href={`mailto:${email}`} className="inline-flex items-center gap-1 hover:text-foreground">
              <Mail className="h-3.5 w-3.5" />
              {email}
            </a>
          )}
          <Link href={`/c/${company.slug}/aydinlatma`} className="inline-flex items-center gap-1 hover:text-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            {lang === "tr" ? "KVKK Aydınlatma Metni" : "Privacy Notice"}
          </Link>
        </p>
        <p className="mt-3">
          {lang === "tr" ? "Başvurular" : "Applications powered by"}{" "}
          <Link href="/" className="font-medium hover:text-foreground">
            {appConfig.name}
          </Link>
          {lang === "tr" ? " ile yönetilir." : "."}
        </p>
      </footer>
    </div>
  );
}

function JobMeta({ job }: { job: PublicJob }) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
      {t(job.dept) && (
        <span className="inline-flex items-center gap-1.5">
          <Briefcase className="h-3.5 w-3.5" />
          {t(job.dept)}
        </span>
      )}
      {t(job.location) && (
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" />
          {t(job.location)}
        </span>
      )}
      {t(job.type) && (
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          {t(job.type)}
        </span>
      )}
    </div>
  );
}

export function CareersHome({ company, jobs, query }: { company: PublicCompany; jobs: PublicJob[]; query: string }) {
  const { lang } = useLang();
  const tr = lang === "tr";
  const about = splitAbout(company.about);
  return (
    <Shell company={company}>
      <h1 className="font-display text-3xl font-bold tracking-tight">{tr ? `${company.name} ekibine katıl` : `Join ${company.name}`}</h1>
      {about.text && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-foreground/80">{about.text}</p>}
      {about.email && (
        <a href={`mailto:${about.email}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <Mail className="h-4 w-4" />
          {about.email}
        </a>
      )}

      <ol className="mt-8 grid gap-3 sm:grid-cols-4">
        {(tr ? ["Başvuru", "Ön değerlendirme", "Mülakat", "Teklif"] : ["Application", "Screening", "Interview", "Offer"]).map((step, i) => (
          <li key={step} className="rounded-xl border border-border bg-card px-4 py-3">
            <span className="label-mono text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
            <p className="mt-0.5 text-sm font-semibold">{step}</p>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 label-mono text-muted-foreground">
        {tr ? "Açık pozisyonlar" : "Open positions"} · {jobs.length}
      </h2>
      <div className="mt-3 space-y-3">
        {jobs.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
            {tr ? "Şu an açık pozisyon yok. Daha sonra tekrar göz atın." : "No open positions right now. Check back soon."}
          </p>
        )}
        {jobs.map((job) => (
          <Link
            key={job.id}
            href={`/c/${company.slug}/${job.id}${query}`}
            className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft transition-colors hover:border-primary/40"
          >
            <div className="min-w-0 flex-1">
              <p className="font-display text-[17px] font-semibold tracking-tight">{job.title}</p>
              <div className="mt-1.5">
                <JobMeta job={job} />
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </div>
    </Shell>
  );
}

export function JobAd({ company, job, source, query, ai }: { company: PublicCompany; job: PublicJob; source: string; query: string; ai: boolean }) {
  const { lang } = useLang();
  const tr = lang === "tr";
  const criteria = toList(job.requirements);
  return (
    <Shell company={company}>
      <Link href={`/c/${company.slug}${query}`} className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" />
        {tr ? "Tüm pozisyonlar" : "All positions"}
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">{job.title}</h1>
      <div className="mt-2">
        <JobMeta job={job} />
      </div>

      {job.description && <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">{job.description}</p>}

      {criteria.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-semibold tracking-tight">{tr ? "Aradığımız nitelikler" : "What we're looking for"}</h2>
          <ul className="mt-3 space-y-2">
            {criteria.map((c) => (
              <li key={c} className="flex items-start gap-2.5 text-[14.5px] leading-relaxed">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {c}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ApplyForm company={company} job={job} source={source} ai={ai} />
    </Shell>
  );
}

const APPLY_ERRORS: Record<string, { tr: string; en: string }> = {
  name: { tr: "Lütfen adınızı ve soyadınızı yazın.", en: "Please enter your full name." },
  email: { tr: "Geçerli bir e-posta adresi yazın.", en: "Please enter a valid email address." },
  consent: { tr: "Devam etmek için aydınlatma metnini okuduğunuzu işaretleyin.", en: "Please confirm that you have read the privacy notice." },
  cv_missing: { tr: "Lütfen CV'nizi ekleyin.", en: "Please attach your CV." },
  cv_too_large: { tr: "CV dosyası 4 MB'tan büyük olamaz.", en: "The CV must be 4 MB or smaller." },
  cv_type: { tr: "CV yalnızca PDF veya DOCX olabilir.", en: "The CV must be a PDF or DOCX file." },
  duplicate: { tr: "Bu pozisyona bu e-posta adresiyle zaten başvurdunuz.", en: "You've already applied to this role with this email." },
  job_closed: { tr: "Bu pozisyon artık başvuru kabul etmiyor.", en: "This position is no longer accepting applications." },
  company_full: { tr: "Bu şirket bugün alabileceği başvuru sayısına ulaştı. Lütfen yarın tekrar deneyin.", en: "This company has reached today's application limit. Please try again tomorrow." },
  too_many: { tr: "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.", en: "Too many attempts. Please try again shortly." },
};

/** Upload to the company's server and put the path in the form instead of the file. Returns an error code, or nothing. */
async function sendCv(cv: File, form: FormData, slug: string, jobId: string) {
  const ext = cv.name.split(".").pop()?.toLowerCase();
  if (cv.size === 0) return "cv_missing";
  if (ext !== "pdf" && ext !== "docx") return "cv_type";
  const digest = await crypto.subtle.digest("SHA-256", await cv.arrayBuffer());
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
  const ask = await fetch("/api/apply/cv", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slug, jobId, email: form.get("email"), hash, ext, size: cv.size }),
  });
  const link = (await ask.json().catch(() => ({}))) as { url?: string; path?: string; ticket?: string; error?: string };
  if (!ask.ok || !link.url || !link.path || !link.ticket) return link.error ?? "failed";
  const up = await fetch(link.url, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: cv });
  if (!up.ok) return up.status === 415 ? "cv_type" : up.status === 413 ? "cv_too_large" : "failed";
  form.delete("cv");
  form.set("cv_path", link.path);
  form.set("cv_ticket", link.ticket);
}

function ApplyForm({ company, job, source, ai }: { company: PublicCompany; job: PublicJob; source: string; ai: boolean }) {
  const { lang } = useLang();
  const tr = lang === "tr";
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const cv = form.get("cv");
    if (cv instanceof File && cv.size > 4 * 1024 * 1024) {
      setError(APPLY_ERRORS.cv_too_large[lang]);
      return;
    }
    setSending(true);
    setError(null);
    const explain = (code?: string) => {
      const known = code ? APPLY_ERRORS[code] : undefined;
      setError(known ? known[lang] : tr ? "Başvurunuz gönderilemedi. Lütfen tekrar deneyin." : "Your application couldn't be sent. Please try again.");
    };
    form.set("slug", company.slug);
    form.set("jobId", job.id);
    form.set("source", source);
    try {
      if (company.cvHost && cv instanceof File) {
        // The CV goes straight to the company's own server; only its address there is sent with the form.
        const code = await sendCv(cv, form, company.slug, job.id);
        if (code) return explain(code);
      }
      const res = await fetch("/api/apply", { method: "POST", body: form });
      if (res.ok) {
        setDone(true);
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      explain(body.error);
    } catch {
      setError(tr ? "Bağlantı hatası. Lütfen tekrar deneyin." : "Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="mt-10 rounded-2xl border border-success/30 bg-success/[0.06] p-6 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-success" />
        <p className="mt-3 font-display text-lg font-semibold">{tr ? "Başvurunuz alındı" : "Application received"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {tr ? `Teşekkürler! ${company.name} ekibi başvurunuzu inceleyip sizinle iletişime geçecek.` : `Thank you! The ${company.name} team will review your application and get in touch.`}
        </p>
      </div>
    );
  }

  return (
    <section id="basvur" className="mt-10 rounded-2xl border border-border bg-card p-6 shadow-soft">
      <h2 className="font-display text-xl font-semibold tracking-tight">{tr ? "Başvur" : "Apply"}</h2>
      <form onSubmit={submit} className="mt-5 space-y-4">
        {/* Honeypot — hidden from people, tempting to bots. */}
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ap-name">{tr ? "Ad soyad" : "Full name"} *</Label>
            <Input id="ap-name" name="name" required maxLength={80} autoComplete="name" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-email">{tr ? "E-posta" : "Email"} *</Label>
            <Input id="ap-email" name="email" type="email" required maxLength={120} autoComplete="email" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-phone">{tr ? "Telefon" : "Phone"}</Label>
            <Input id="ap-phone" name="phone" type="tel" maxLength={30} autoComplete="tel" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-linkedin">LinkedIn</Label>
            <Input id="ap-linkedin" name="linkedin" inputMode="url" maxLength={200} placeholder="linkedin.com/in/…" />
          </div>
          {company.osgb && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ap-belge">{tr ? "İSG belgeniz" : "Your safety certificate"} *</Label>
              <select id="ap-belge" name="belge" required defaultValue="" className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="" disabled>{tr ? "Seçin" : "Choose"}</option>
                <option value="a">{tr ? "A sınıfı iş güvenliği uzmanı" : "Safety specialist, class A"}</option>
                <option value="b">{tr ? "B sınıfı iş güvenliği uzmanı" : "Safety specialist, class B"}</option>
                <option value="c">{tr ? "C sınıfı iş güvenliği uzmanı" : "Safety specialist, class C"}</option>
                <option value="hekim">{tr ? "İşyeri hekimi" : "Workplace physician"}</option>
                <option value="dsp">{tr ? "Diğer sağlık personeli" : "Other health staff"}</option>
                <option value="yok">{tr ? "Belgem yok" : "No certificate"}</option>
              </select>
            </div>
          )}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="ap-cv">{tr ? "CV (PDF veya DOCX, en fazla 4 MB)" : "CV (PDF or DOCX, max 4 MB)"} *</Label>
            <Input id="ap-cv" name="cv" type="file" accept=".pdf,.docx" required aria-describedby="ap-cv-hint" className="h-auto py-2" />
            <p id="ap-cv-hint" className="text-[12.5px] leading-relaxed text-muted-foreground">
              {tr
                ? "Göndermeden önce CV'nizden fotoğraf, sağlık veya engel durumu, din, siyasi görüş, dernek ya da sendika üyeliği, askerlik ve adli sicil bilgilerini çıkarın. Bu bilgiler başvuru için istenmez."
                : "Before sending, remove your photo and any details about health or disability, religion, politics, association or union membership, military service and criminal record. They are not needed to apply."}
            </p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="ap-note">{tr ? "Eklemek istedikleriniz" : "Anything you'd like to add"}</Label>
            <textarea
              id="ap-note"
              name="note"
              maxLength={1000}
              rows={3}
              className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/40 px-4 py-3 text-[12.5px] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            {tr
              ? `Kişisel verileriniz, 6698 sayılı KVKK kapsamında veri sorumlusu ${company.name} tarafından yalnızca işe alım sürecinin yürütülmesi amacıyla işlenir. ${company.cvHost ? `Başvurunuz ve CV'niz ${company.cvHost.label} (${company.cvHost.name}) saklanır. Formdaki bilgiler oraya İk-Mete'nin yurt dışındaki sunucusundan (Vercel, ABD) geçerek ulaşır, orada saklanmaz.` : "Veriler yurt dışındaki sunucularda (Supabase, İrlanda ve Vercel, ABD) saklanır ve işlenir."} Kararı her zaman işe alım ekibi verir.`
              : `Your personal data is processed by ${company.name} as data controller under Turkish Law No. 6698 (KVKK), solely to run the recruitment process. ${company.cvHost ? `Your application and CV are kept on the company's own server (${company.cvHost.name}). The form details get there through İk-Mete's server abroad (Vercel, USA), which does not store them.` : "It is stored and processed on servers outside Türkiye (Supabase, Ireland and Vercel, USA)."} The hiring team always makes the decision.`}
          </p>
        </div>
        <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-foreground/80">
          <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)]" />
          <span>
            {tr ? (
              <>
                Kişisel verilerimin işe alım süreci kapsamında işlenmesine ilişkin{" "}
                <a href={`/c/${company.slug}/aydinlatma`} target="_blank" className="font-medium text-primary underline underline-offset-2">
                  aydınlatma metnini
                </a>{" "}
                okudum.
              </>
            ) : (
              <>
                I have read the{" "}
                <a href={`/c/${company.slug}/aydinlatma`} target="_blank" className="font-medium text-primary underline underline-offset-2">
                  privacy notice
                </a>{" "}
                on how my personal data is processed for recruitment.
              </>
            )}
          </span>
        </label>
        {ai && (
          <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-foreground/80">
            <input type="checkbox" name="ai_consent" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)]" />
            <span>
              {tr
                ? "İsteğe bağlı: CV'min tamamının, ilana uygunluğunun yapay zekâ ile ön değerlendirilmesi için yurt dışındaki Google Gemini hizmetine gönderilmesine açık rıza veriyorum. İşaretlemezsem başvurum yine alınır ve yalnızca insanlar tarafından incelenir."
                : "Optional: I give my explicit consent for my whole CV to be sent to the Google Gemini service outside Türkiye for an AI pre-assessment against this role. If I leave this unticked, my application is still received and reviewed only by people."}
            </span>
          </label>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={sending} className="w-full sm:w-auto">
          {sending && <Loader2 className="h-4 w-4 animate-spin" />}
          {tr ? "Başvuruyu gönder" : "Submit application"}
        </Button>
      </form>
    </section>
  );
}

export function PrivacyNotice({ company, ai }: { company: PublicCompany; ai: boolean }) {
  const { lang } = useLang();
  const tr = lang === "tr";
  const name = company.name || (tr ? "Şirket" : "The company");
  const { email } = splitAbout(company.about);
  const contact = email ? (
    <a href={`mailto:${email}`} className="font-medium text-primary underline underline-offset-2">
      {email}
    </a>
  ) : null;

  const sections: { title: string; body: React.ReactNode }[] = tr
    ? [
        {
          title: "1. Veri sorumlusu",
          body: (
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) uyarınca kişisel verileriniz; veri sorumlusu sıfatıyla <b>{name}</b> tarafından aşağıda açıklanan
              kapsamda işlenebilecektir. İletişim: {contact ?? "—"}
            </p>
          ),
        },
        {
          title: "2. İşlenen kişisel veriler",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li><b>Kimlik ve iletişim:</b> ad soyad, e-posta adresi, telefon numarası, LinkedIn profil bağlantısı</li>
              <li><b>Özgeçmiş bilgileri:</b> CV&apos;nizde yer alan eğitim, iş deneyimi, beceri, sertifika ve konum bilgileri</li>
              <li><b>Başvuru bilgileri:</b> başvurduğunuz pozisyon, başvuru tarihi ve kanalı, forma eklediğiniz notlar</li>
              <li><b>Süreç bilgileri:</b> değerlendirme sonuçları, mülakat tarihi, işe alım ekibinin notları ve kaydınız üzerinde yapılan işlemlerin zamanı</li>
            </ul>
          ),
        },
        {
          title: "3. İşleme amaçları",
          body: (
            <p>
              Başvurunuzun alınması ve değerlendirilmesi, pozisyon kriterleriyle eşleştirilmesi, sizinle iletişime geçilmesi, mülakat ve seçim süreçlerinin yürütülmesi,
              uygun görülmeniz hâlinde teklif sürecinin başlatılması ve işe alım süreçlerinin iyileştirilmesi için kişiyi tanımlamayan istatistiksel raporlama.
            </p>
          ),
        },
        {
          title: "4. Yapay zekâ destekli ön değerlendirme",
          body: (
            <p>
              {ai
                ? "Başvuru formunda ayrıca açık rıza verirseniz CV'nizin tamamı, pozisyonun kriterlerine uygunluğunun ön değerlendirmesi için Google Gemini hizmetine gönderilir ve size bir uygunluk puanı atanır. Rıza vermezseniz CV'niz yapay zekâya gönderilmez ve bu durum başvurunuzu olumsuz etkilemez. Rızanızı istediğiniz zaman geri alabilirsiniz."
                : company.cvHost ? "CV'niz yapay zekâya gönderilmez; başvurunuzu yalnızca işe alım ekibi inceler." : "Bu kariyer sayfasından gönderilen CV'ler şu anda yapay zekâya gönderilmez; başvurunuzu yalnızca işe alım ekibi inceler. CV'nizi şirkete başka bir yoldan ilettiyseniz ve şirket yapay zekâ ile ön değerlendirme yaparsa, dosya Google Gemini hizmetine gönderilir."}{" "}
              {!company.cvHost && "Yapay zekâ puanı yalnızca işe alım ekibine yardımcı bir göstergedir; "}
              <b>{company.cvHost ? "Başvurunuz" : "başvurunuz"} hakkındaki nihai karar her zaman bir insan tarafından verilir.</b> Değerlendirmede yaş, cinsiyet, din, etnik köken, engellilik gibi özellikler dikkate alınmaz.
              {!company.cvHost && " Bu değerlendirmeye itiraz etme hakkınız saklıdır."}
            </p>
          ),
        },
        {
          title: "5. Hukuki sebepler ve toplama yöntemi",
          body: (
            <p>
              Verileriniz, bu kariyer sayfasındaki başvuru formu üzerinden elektronik ortamda toplanır. İşleme; KVKK m. 5/2-(c) uyarınca bir sözleşmenin (iş sözleşmesi)
              kurulması için gerekli olması, m. 5/2-(f) uyarınca veri sorumlusunun meşru menfaati ve yapay zekâ ile ön değerlendirme yapılacaksa bunun için ayrıca verdiğiniz açık rızanız hukuki sebeplerine dayanır. Sağlık, engel durumu, din, dernek veya sendika üyeliği gibi özel nitelikli veriler (m. 6) istenmez; CV&apos;nizde bulunmamasını rica ederiz.
            </p>
          ),
        },
        {
          title: "6. Verilerin aktarılması",
          body: (
            <p>
              {company.cvHost ? (
                <>
                  Başvuru bilgileriniz, CV&apos;niz ve süreç kayıtlarınız {company.cvHost.label} ({company.cvHost.name}) şifreli olarak saklanır. CV&apos;niz oraya doğrudan tarayıcınızdan gider. Formdaki
                  diğer bilgiler ve işe alım ekibinin ekranında açtığı kayıtlar, veri işleyen sıfatıyla İk-Mete yazılımının sunucusundan (Vercel, ABD) geçer ve bu yönüyle <b>yurt dışına aktarılır</b>; orada
                  saklanmaz. Supabase&apos;de (İrlanda) yalnızca kayıt numaraları ve işlem zamanları tutulur. Size e-posta gönderilirse adınız ve e-posta adresiniz e-posta hizmet sağlayıcısına iletilir.
                </>
              ) : (
                <>
                  Başvurunuz, veri işleyen sıfatıyla İk-Mete yazılımı üzerinden alınır ve <b>yurt dışına aktarılır</b>: Supabase (veritabanı ve CV dosyaları, İrlanda), Vercel (sitenin sunucusu, ABD)
                  {ai ? ", açık rıza verirseniz Google (Gemini yapay zekâ hizmeti, ABD ve diğer ülkeler)" : ""} ve size e-posta gönderilirse e-posta hizmet sağlayıcısı.
                </>
              )}{" "}
              Veriler
              ayrıca mevzuatın gerektirdiği hâllerde yetkili kamu kurumlarıyla paylaşılır. Yurt dışına aktarım KVKK m. 9&apos;a tabidir; kullanılan aktarım güvencesi hakkında bilgiyi 9. bölümdeki
              adresten isteyebilirsiniz.
            </p>
          ),
        },
        {
          title: "7. Saklama süresi",
          body: (
            <p>
              Başvurunuz ve CV&apos;niz, kaydınız üzerinde yapılan son işlemden itibaren <b>1 yıl</b> saklanır ve sonra otomatik olarak silinir. İşe alınırsanız kaydınız bu kuralın
              dışında kalır ve iş ilişkisi kapsamında saklanabilir. Süre dolmadan silinmesini talep edebilirsiniz.
            </p>
          ),
        },
        {
          title: "8. Haklarınız (KVKK m. 11)",
          body: (
            <>
              <p>Veri sahibi olarak şu haklara sahipsiniz:</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme ve işlenmişse bilgi talep etme</li>
                <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme</li>
                <li>Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme</li>
                <li>Eksik veya yanlış işlenmiş verilerin düzeltilmesini isteme</li>
                <li>KVKK m. 7 kapsamında silinmesini veya yok edilmesini isteme ve bunun aktarılan üçüncü kişilere bildirilmesini talep etme</li>
                <li>İşlenen verilerin otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etme</li>
                <li>Kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
              </ul>
            </>
          ),
        },
        {
          title: "9. Başvuru yöntemi",
          body: (
            <p>
              Haklarınıza ilişkin taleplerinizi, kimliğinizi doğrulayacak bilgilerle birlikte {contact ?? "şirketimize"} adresine e-posta ile iletebilirsiniz. Talepleriniz,
              niteliğine göre en geç 30 gün içinde sonuçlandırılır. Ayrıca Kişisel Verileri Koruma Kurumu&apos;na şikâyette bulunma hakkınız saklıdır.
            </p>
          ),
        },
      ]
    : [
        {
          title: "1. Data controller",
          body: (
            <p>
              Under Turkish Law No. 6698 on the Protection of Personal Data (&quot;KVKK&quot;), your personal data is processed by <b>{name}</b> as data controller, as described
              below. Contact: {contact ?? "—"}
            </p>
          ),
        },
        {
          title: "2. Data we process",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li><b>Identity and contact:</b> name, email, phone number, LinkedIn profile link</li>
              <li><b>Résumé details:</b> education, work history, skills, certificates and location in your CV</li>
              <li><b>Application details:</b> the role, date and channel of your application, and any notes you add</li>
              <li><b>Process data:</b> assessment results, interview dates, the hiring team&apos;s notes and when actions were taken on your record</li>
            </ul>
          ),
        },
        {
          title: "3. Purposes",
          body: (
            <p>
              Receiving and assessing your application, matching it to role criteria, contacting you, running interviews and selection, starting an offer if you are
              selected, and anonymous statistical reporting to improve our hiring.
            </p>
          ),
        },
        {
          title: "4. AI-assisted screening",
          body: (
            <p>
              {ai
                ? "If you give separate explicit consent on the application form, your whole CV is sent to Google Gemini to pre-assess how well it fits the role's criteria, and you are given a fit score. Without consent your CV is not sent to the AI, and this does not count against you. You can withdraw consent at any time."
                : company.cvHost ? "Your CV is not sent to any AI; only the hiring team reviews your application." : "CVs sent through this careers page are currently not sent to any AI; only the hiring team reviews your application. If you gave the company your CV another way and it uses AI screening, the file is sent to Google Gemini."}{" "}
              {!company.cvHost && "An AI score is only an aid for the hiring team; "}
              <b>{company.cvHost ? "The" : "the"} final decision about your application is always made by a person.</b> Characteristics such as age, gender, religion, ethnicity or disability are not taken into account.
              {!company.cvHost && " You may object to this assessment."}
            </p>
          ),
        },
        {
          title: "5. Legal basis and collection",
          body: (
            <p>
              Your data is collected electronically through the application form on this careers page. Processing relies on KVKK Art. 5/2-(c) (necessary to conclude a
              contract), Art. 5/2-(f) (the controller&apos;s legitimate interest) and, for any AI pre-assessment, the separate explicit consent you give. Special categories of data (Art. 6), such as
              health, religion or union membership, are not requested; please leave them out of your CV.
            </p>
          ),
        },
        {
          title: "6. Transfers",
          body: (
            <p>
              {company.cvHost ? (
                <>
                  Your application, CV and process records are kept encrypted on the company&apos;s own server ({company.cvHost.name}). Your CV goes there straight from your browser. The other form details, and
                  records the hiring team opens, pass through the server of the İk-Mete software (Vercel, USA), acting as data processor, and in that sense <b>are transferred outside Türkiye</b>; they are not
                  stored there. Supabase (Ireland) holds only record numbers and times of actions. If you are emailed, your name and address go to the email provider.
                </>
              ) : (
                <>
                  Your application is received through the İk-Mete software, acting as data processor, and <b>is transferred outside Türkiye</b>: Supabase (database and CV files, Ireland), Vercel (web server,
                  USA){ai ? ", Google if you consent (Gemini AI service, USA and other countries)" : ""} and, if you are emailed, the email provider.
                </>
              )}{" "}
              Data is also shared with
              competent public authorities where the law requires it. Transfers abroad are subject to KVKK Art. 9; you can ask which safeguard is used at the address in section 9.
            </p>
          ),
        },
        {
          title: "7. Retention",
          body: (
            <p>
              Your application and CV are kept for <b>1 year</b> after the last action on your record, then deleted automatically. If you are hired, your record is exempt and may be
              kept as part of your employment. You can ask for earlier deletion at any time.
            </p>
          ),
        },
        {
          title: "8. Your rights (KVKK Art. 11)",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li>Learn whether your data is processed and request information about it</li>
              <li>Learn the purpose of processing and whether it is used accordingly</li>
              <li>Know the third parties to whom it is transferred, in Türkiye or abroad</li>
              <li>Request correction of incomplete or inaccurate data</li>
              <li>Request deletion or destruction under KVKK Art. 7, and that third parties be notified</li>
              <li>Object to a result against you arising from automated analysis of your data</li>
              <li>Claim compensation for damage caused by unlawful processing</li>
            </ul>
          ),
        },
        {
          title: "9. How to apply",
          body: (
            <p>
              Send your request, with details that let us verify your identity, to {contact ?? "us"} by email. Requests are answered within 30 days at the latest. You also
              have the right to complain to the Personal Data Protection Authority.
            </p>
          ),
        },
      ];

  return (
    <Shell company={company}>
      <Link href={`/c/${company.slug}`} className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" />
        {tr ? "Açık pozisyonlar" : "Open positions"}
      </Link>
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">{tr ? "Aday Aydınlatma Metni" : "Candidate Privacy Notice"}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{tr ? "6698 sayılı KVKK madde 10 kapsamında" : "Under Article 10 of Law No. 6698 (KVKK)"}</p>
      <div className="mt-6 space-y-6 text-[14.5px] leading-relaxed text-foreground/85">
        {sections.map((sec) => (
          <section key={sec.title}>
            <h2 className="font-display text-base font-semibold tracking-tight text-foreground">{sec.title}</h2>
            <div className="mt-1.5">{sec.body}</div>
          </section>
        ))}
      </div>
    </Shell>
  );
}
