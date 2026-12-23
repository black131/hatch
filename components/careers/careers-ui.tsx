"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, Clock, ExternalLink, Loader2, MapPin } from "lucide-react";
import appConfig from "@/app.config";
import { useLang } from "@/components/i18n/language-provider";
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
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-card/70 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4">
          <Link href={`/c/${company.slug}`} className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold text-white" style={{ backgroundImage: "var(--grad-brand)" }}>
              {initials(company.name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[17px] font-bold tracking-tight">{company.name}</span>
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
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        {lang === "tr" ? "Başvurular" : "Applications powered by"}{" "}
        <Link href="/" className="font-medium hover:text-foreground">
          {appConfig.name}
        </Link>
        {lang === "tr" ? " ile yönetilir." : "."}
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
  return (
    <Shell company={company}>
      <h1 className="font-display text-3xl font-bold tracking-tight">{tr ? `${company.name} ekibine katıl` : `Join ${company.name}`}</h1>
      {company.about && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-foreground/80">{company.about}</p>}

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

export function JobAd({ company, job, source, query }: { company: PublicCompany; job: PublicJob; source: string; query: string }) {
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

      <ApplyForm company={company} job={job} source={source} />
    </Shell>
  );
}

const APPLY_ERRORS: Record<string, { tr: string; en: string }> = {
  name: { tr: "Lütfen adınızı ve soyadınızı yazın.", en: "Please enter your full name." },
  email: { tr: "Geçerli bir e-posta adresi yazın.", en: "Please enter a valid email address." },
  consent: { tr: "Devam etmek için aydınlatma metnini onaylayın.", en: "Please accept the privacy notice to continue." },
  cv_missing: { tr: "Lütfen CV'nizi ekleyin.", en: "Please attach your CV." },
  cv_too_large: { tr: "CV dosyası 10 MB'tan büyük olamaz.", en: "The CV must be 10 MB or smaller." },
  cv_type: { tr: "CV yalnızca PDF veya DOCX olabilir.", en: "The CV must be a PDF or DOCX file." },
  duplicate: { tr: "Bu pozisyona bu e-posta adresiyle zaten başvurdunuz.", en: "You've already applied to this role with this email." },
  job_closed: { tr: "Bu pozisyon artık başvuru kabul etmiyor.", en: "This position is no longer accepting applications." },
  too_many: { tr: "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.", en: "Too many attempts. Please try again shortly." },
};

function ApplyForm({ company, job, source }: { company: PublicCompany; job: PublicJob; source: string }) {
  const { lang } = useLang();
  const tr = lang === "tr";
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    form.set("slug", company.slug);
    form.set("jobId", job.id);
    form.set("source", source);
    try {
      const res = await fetch("/api/apply", { method: "POST", body: form });
      if (res.ok) {
        setDone(true);
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      const known = body.error ? APPLY_ERRORS[body.error] : undefined;
      setError(known ? known[lang] : tr ? "Başvurunuz gönderilemedi. Lütfen tekrar deneyin." : "Your application couldn't be sent. Please try again.");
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
            <Input id="ap-linkedin" name="linkedin" type="url" maxLength={200} placeholder="https://linkedin.com/in/…" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="ap-cv">{tr ? "CV (PDF veya DOCX, en fazla 10 MB)" : "CV (PDF or DOCX, max 10 MB)"} *</Label>
            <Input id="ap-cv" name="cv" type="file" accept=".pdf,.docx" required className="h-auto py-2" />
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
        <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-foreground/80">
          <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)]" />
          <span>
            {tr ? (
              <>
                Kişisel verilerimin işe alım süreci kapsamında işlenmesine ilişkin{" "}
                <a href={`/c/${company.slug}/aydinlatma`} target="_blank" className="font-medium text-primary underline underline-offset-2">
                  aydınlatma metnini
                </a>{" "}
                okudum ve kabul ediyorum.
              </>
            ) : (
              <>
                I have read and accept the{" "}
                <a href={`/c/${company.slug}/aydinlatma`} target="_blank" className="font-medium text-primary underline underline-offset-2">
                  privacy notice
                </a>{" "}
                on how my personal data is processed for recruitment.
              </>
            )}
          </span>
        </label>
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

export function PrivacyNotice({ company }: { company: PublicCompany }) {
  const { lang } = useLang();
  const tr = lang === "tr";
  const name = company.name || (tr ? "Şirket" : "The company");
  return (
    <Shell company={company}>
      <h1 className="font-display text-2xl font-bold tracking-tight">{tr ? "Aday Aydınlatma Metni" : "Candidate Privacy Notice"}</h1>
      <div className="mt-6 space-y-4 text-[14.5px] leading-relaxed text-foreground/85">
        {tr ? (
          <>
            <p>
              Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) uyarınca, veri sorumlusu sıfatıyla <b>{name}</b> tarafından iş başvurunuz kapsamında
              kişisel verilerinizin nasıl işlendiğini açıklamak amacıyla hazırlanmıştır.
            </p>
            <p>
              <b>İşlenen veriler:</b> Ad soyad, e-posta, telefon, LinkedIn profil bağlantısı, CV&apos;nizde yer alan eğitim ve iş deneyimi bilgileri ile başvuru
              formuna eklediğiniz notlar.
            </p>
            <p>
              <b>Amaç:</b> Başvurunuzun değerlendirilmesi, uygun pozisyonlarla eşleştirilmesi, sizinle iletişime geçilmesi ve mülakat süreçlerinin yürütülmesi.
              CV&apos;niz, pozisyonun kriterlerine göre ön değerlendirme yapılması amacıyla yapay zekâ destekli bir yazılım ile analiz edilebilir; nihai karar her
              zaman işe alım ekibi tarafından verilir. Değerlendirmede yaş, cinsiyet, din, etnik köken gibi özellikler dikkate alınmaz.
            </p>
            <p>
              <b>Aktarım:</b> Verileriniz, işe alım yazılımı ve barındırma hizmeti sağlayıcılarıyla (bulut altyapısı ve yapay zekâ hizmeti dâhil) yalnızca bu
              amaçlarla ve gerekli güvenlik önlemleri alınarak paylaşılabilir; bu sağlayıcıların sunucuları yurt dışında bulunabilir.
            </p>
            <p>
              <b>Saklama süresi:</b> Başvurunuz, değerlendirme süreci ve sonrasında makul bir süre boyunca saklanır; süre sonunda silinir veya anonim hâle getirilir.
            </p>
            <p>
              <b>Haklarınız:</b> KVKK&apos;nın 11. maddesi kapsamında verilerinize erişme, düzeltilmesini veya silinmesini isteme ve itiraz etme haklarına
              sahipsiniz. Taleplerinizi {name} ile iletişime geçerek iletebilirsiniz.
            </p>
          </>
        ) : (
          <>
            <p>
              This notice explains how <b>{name}</b>, as data controller, processes your personal data in connection with your job application under Turkish Law
              No. 6698 on the Protection of Personal Data (KVKK).
            </p>
            <p>
              <b>Data processed:</b> name, email, phone, LinkedIn profile link, the education and work history in your CV, and any notes you add to the form.
            </p>
            <p>
              <b>Purpose:</b> assessing your application, matching it to suitable roles, contacting you and running interviews. Your CV may be analysed by
              AI-assisted software against the role&apos;s criteria as a preliminary step; the final decision is always made by the hiring team. Characteristics
              such as age, gender, religion or ethnicity are not taken into account.
            </p>
            <p>
              <b>Transfers:</b> your data may be shared, only for these purposes and with appropriate safeguards, with recruitment-software and hosting providers
              (including cloud infrastructure and an AI service), whose servers may be located outside Türkiye.
            </p>
            <p>
              <b>Retention:</b> your application is kept for the assessment and a reasonable period afterwards, then deleted or anonymised.
            </p>
            <p>
              <b>Your rights:</b> under Article 11 of KVKK you may request access to, correction or deletion of your data, and object to processing, by contacting{" "}
              {name}.
            </p>
          </>
        )}
        <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          {tr ? "Bu metin bir şablondur; yayın öncesinde hukuk danışmanınızla gözden geçirin." : "This is a template; have it reviewed by your legal counsel before relying on it."}
        </p>
      </div>
    </Shell>
  );
}
