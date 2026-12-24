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
  cv_too_large: { tr: "CV dosyası 4 MB'tan büyük olamaz.", en: "The CV must be 4 MB or smaller." },
  cv_type: { tr: "CV yalnızca PDF veya DOCX olabilir.", en: "The CV must be a PDF or DOCX file." },
  duplicate: { tr: "Bu pozisyona bu e-posta adresiyle zaten başvurdunuz.", en: "You've already applied to this role with this email." },
  job_closed: { tr: "Bu pozisyon artık başvuru kabul etmiyor.", en: "This position is no longer accepting applications." },
  company_full: { tr: "Bu şirket bugün alabileceği başvuru sayısına ulaştı. Lütfen yarın tekrar deneyin.", en: "This company has reached today's application limit. Please try again tomorrow." },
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
    const form = new FormData(e.currentTarget);
    const cv = form.get("cv");
    if (cv instanceof File && cv.size > 4 * 1024 * 1024) {
      setError(APPLY_ERRORS.cv_too_large[lang]);
      return;
    }
    setSending(true);
    setError(null);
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
            <Label htmlFor="ap-cv">{tr ? "CV (PDF veya DOCX, en fazla 4 MB)" : "CV (PDF or DOCX, max 4 MB)"} *</Label>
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
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/40 px-4 py-3 text-[12.5px] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            {tr
              ? `Kişisel verileriniz, 6698 sayılı KVKK kapsamında veri sorumlusu ${company.name} tarafından yalnızca işe alım sürecinin yürütülmesi amacıyla işlenir. CV'niz yapay zekâ destekli yazılımla ön değerlendirmeye alınabilir; nihai karar işe alım ekibine aittir.`
              : `Your personal data is processed by ${company.name} as data controller under Turkish Law No. 6698 (KVKK), solely to run the recruitment process. Your CV may be pre-screened with AI-assisted software; the final decision rests with the hiring team.`}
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
              <li><b>Süreç bilgileri:</b> değerlendirme sonuçları, mülakat tarihi ve işe alım ekibinin notları</li>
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
              CV&apos;niz, pozisyonun kriterlerine uygunluğunun ön değerlendirmesi için yapay zekâ destekli bir yazılımla analiz edilir ve size bir uygunluk puanı atanır.
              Bu puan yalnızca işe alım ekibine yardımcı bir göstergedir; <b>başvurunuz hakkındaki nihai karar her zaman bir insan tarafından verilir.</b> Değerlendirmede
              yaş, cinsiyet, din, etnik köken, engellilik gibi özellikler dikkate alınmaz. Bu değerlendirmeye itiraz etme hakkınız saklıdır.
            </p>
          ),
        },
        {
          title: "5. Hukuki sebepler ve toplama yöntemi",
          body: (
            <p>
              Verileriniz, bu kariyer sayfasındaki başvuru formu üzerinden elektronik ortamda toplanır. İşleme; KVKK m. 5/2-(c) uyarınca bir sözleşmenin (iş sözleşmesi)
              kurulması için gerekli olması, m. 5/2-(f) uyarınca veri sorumlusunun meşru menfaati ve başvuru formunda verdiğiniz onayınız hukuki sebeplerine dayanır.
            </p>
          ),
        },
        {
          title: "6. Verilerin aktarılması",
          body: (
            <p>
              Verileriniz; yalnızca yukarıdaki amaçlarla ve gerekli güvenlik önlemleri alınarak, işe alım yazılımının kullandığı Supabase (veritabanı ve CV dosyaları),
              Vercel (barındırma) ve Google (Gemini yapay zekâ hizmeti; CV&apos;niz analiz için iletilir) hizmetlerine ve mevzuatın izin verdiği hâllerde yetkili kamu kurumlarına aktarılabilir. Hizmet sağlayıcıların sunucuları yurt dışında bulunabilir; yurt dışına aktarım,
              KVKK m. 9&apos;da öngörülen şartlara uygun olarak yapılır.
            </p>
          ),
        },
        {
          title: "7. Saklama süresi",
          body: (
            <p>
              Başvuru verileriniz, işe alım süreci boyunca ve sürecin sona ermesinden itibaren en fazla <b>1 yıl</b> süreyle saklanır; süre sonunda silinir, yok edilir
              veya anonim hâle getirilir. Bu süre dolmadan silinmesini talep edebilirsiniz.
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
              <li><b>Process data:</b> assessment results, interview dates and the hiring team&apos;s notes</li>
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
              Your CV is analysed by AI-assisted software to pre-assess how well it fits the role&apos;s criteria and is given a fit score. The score is only an aid for the
              hiring team; <b>the final decision about your application is always made by a person.</b> Characteristics such as age, gender, religion, ethnicity or
              disability are not taken into account. You may object to this assessment.
            </p>
          ),
        },
        {
          title: "5. Legal basis and collection",
          body: (
            <p>
              Your data is collected electronically through the application form on this careers page. Processing relies on KVKK Art. 5/2-(c) (necessary to conclude a
              contract), Art. 5/2-(f) (the controller&apos;s legitimate interest) and the consent you give on the form.
            </p>
          ),
        },
        {
          title: "6. Transfers",
          body: (
            <p>
              Your data may be shared, only for the purposes above and with appropriate safeguards, with the services the recruitment software runs on: Supabase (database
              and CV files), Vercel (hosting) and Google (the Gemini AI service, which receives your CV for analysis), and,
              where the law permits, with competent public authorities. Providers&apos; servers may be located outside Türkiye; any such transfer follows the conditions of
              KVKK Art. 9.
            </p>
          ),
        },
        {
          title: "7. Retention",
          body: (
            <p>
              Your application data is kept during the hiring process and for up to <b>1 year</b> after it ends, then deleted, destroyed or anonymised. You can ask for
              earlier deletion at any time.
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
