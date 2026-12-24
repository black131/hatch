"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Globe, Inbox, Loader2, Share2 } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { ScoreBadge } from "@/components/app/score";
import { WorkspaceNotice } from "@/components/app/workspace-notice";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useLang } from "@/components/i18n/language-provider";
import { useWorkspace, type CompanyProfile } from "@/lib/data/workspace";
import { SOURCE_META } from "@/lib/demo/data";
import { formatDate } from "@/lib/utils";
import { joinAbout, splitAbout } from "@/lib/contact-line";

/** Turkish-aware slug: "Mete İK Danışmanlık" → "mete-ik-danismanlik". */
function slugify(text: string) {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
  return text
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşüâîû]/g, (c) => map[c] ?? c)
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

const CHANNELS = [
  { key: "linkedin", tr: "LinkedIn", en: "LinkedIn" },
  { key: "kariyernet", tr: "Kariyer.net", en: "Kariyer.net" },
  { key: "", tr: "Genel link", en: "General link" },
] as const;

const useOrigin = () =>
  useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-primary hover:bg-primary/10"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}

function ProfileForm({ initial, onSaved }: { initial: CompanyProfile; onSaved?: () => void }) {
  const { lang } = useLang();
  const { saveCompany } = useWorkspace();
  const tr = lang === "tr";
  const about = splitAbout(initial.about);
  const [form, setForm] = useState({ ...initial, about: about.text });
  const [contact, setContact] = useState(about.email);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const set = (k: keyof CompanyProfile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveCompany({ ...form, about: joinAbout(form.about, contact) });
      setSaved(true);
      onSaved?.();
    } catch (err) {
      setError((err as { message?: string })?.message ?? (tr ? "Kaydedilemedi." : "Couldn't save."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="co-name">{tr ? "Şirket adı" : "Company name"}</Label>
          <Input
            id="co-name"
            required
            maxLength={80}
            value={form.name}
            onChange={(e) => {
              const name = e.target.value;
              setSaved(false);
              setForm((f) => ({ ...f, name, slug: f.slug && f.slug !== slugify(f.name) ? f.slug : slugify(name) }));
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="co-slug">{tr ? "Sayfa adresi" : "Page address"}</Label>
          <div className="flex items-center rounded-lg border border-input bg-card pl-3 text-sm focus-within:ring-2 focus-within:ring-ring">
            <span className="shrink-0 text-muted-foreground">/c/</span>
            <input
              id="co-slug"
              required
              minLength={3}
              maxLength={40}
              pattern="[a-z0-9][a-z0-9-]{1,38}[a-z0-9]"
              value={form.slug}
              onChange={(e) => {
                setSaved(false);
                setForm((f) => ({ ...f, slug: e.target.value.toLowerCase() }));
              }}
              className="h-10 w-full bg-transparent pr-3 focus:outline-none"
            />
          </div>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="co-web">{tr ? "Web sitesi (isteğe bağlı)" : "Website (optional)"}</Label>
          <Input id="co-web" inputMode="url" maxLength={200} placeholder={tr ? "sirketiniz.com" : "yourcompany.com"} value={form.website} onChange={set("website")} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="co-about">{tr ? "Şirketiniz hakkında" : "About your company"}</Label>
          <textarea
            id="co-about"
            maxLength={1850}
            rows={4}
            value={form.about}
            onChange={set("about")}
            placeholder={tr ? "Adaylara kendinizi tanıtın: ne yapıyorsunuz, nasıl bir ekipsiniz, neden sizinle çalışmalılar?" : "Tell candidates who you are, what you do and why they should join."}
            className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="co-contact">{tr ? "KVKK iletişim e-postası" : "Privacy contact email"}</Label>
          <Input
            id="co-contact"
            type="email"
            required
            maxLength={120}
            placeholder="info@sirketiniz.com"
            value={contact}
            onChange={(e) => {
              setSaved(false);
              setContact(e.target.value);
            }}
          />
          <p className="text-xs text-muted-foreground">
            {tr
              ? "Adaylar verileriyle ilgili taleplerini buraya yazar. Aydınlatma metninde ve sayfa altında görünür."
              : "Applicants send data requests here. It appears in the privacy notice and the page footer."}
          </p>
        </div>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-center justify-end gap-3">
        {saved && <span className="text-sm text-success">{tr ? "Kaydedildi" : "Saved"}</span>}
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {tr ? "Kaydet" : "Save"}
        </Button>
      </div>
    </form>
  );
}

export default function CareersSettingsPage() {
  const { lang, t } = useLang();
  const { company, jobs, candidates, user, loading, error, live } = useWorkspace();
  const origin = useOrigin();
  const tr = lang === "tr";
  const [editing, setEditing] = useState(false);

  const openJobs = jobs.filter((j) => !j.sample && (j.status === "open" || j.status === "interviewing"));
  const hasSamples = jobs.some((j) => j.sample);
  const applications = candidates
    .filter((c) => c.consentAt)
    .sort((a, b) => (b.appliedAt ?? "").localeCompare(a.appliedAt ?? ""))
    .slice(0, 8);
  const pageUrl = company ? `${origin}/c/${company.slug}` : "";

  if (!live) {
    return <p className="text-sm text-muted-foreground">{tr ? "Kariyer sayfası için giriş yapmanız gerekir." : "Sign in to set up your careers page."}</p>;
  }

  return (
    <div className="mx-auto max-w-[1100px] animate-fade-in space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">{tr ? "Kariyer sayfası" : "Careers page"}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {tr
            ? "İlanlarınızı herkese açık bir sayfada yayınlayın, linkleri LinkedIn ve Kariyer.net'te paylaşın; başvurular doğrudan aday panonuza düşsün."
            : "Publish your roles on a public page, share the links on LinkedIn and Kariyer.net, and applications land straight in your pipeline."}
        </p>
      </div>

      <WorkspaceNotice loading={loading} error={error} />

      {!loading && (!company || editing) && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <h2 className="font-display text-[15px] font-semibold tracking-tight">{company ? (tr ? "Şirket profili" : "Company profile") : tr ? "Kariyer sayfanızı oluşturun" : "Create your careers page"}</h2>
          <p className="mb-4 mt-0.5 text-sm text-muted-foreground">
            {tr ? "Adaylar bu bilgileri kariyer sayfanızın başında görür." : "Candidates see this at the top of your careers page."}
          </p>
          <ProfileForm
            initial={company ?? { name: "", slug: slugify(user?.name || user?.email?.split("@")[0] || ""), about: "", website: "" }}
            onSaved={() => setEditing(false)}
          />
        </section>
      )}

      {company && !editing && (
        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft sm:flex-row sm:items-center">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Globe className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{company.name}</p>
            <p className="truncate text-sm text-muted-foreground">{pageUrl}</p>
            {!splitAbout(company.about).email && (
              <p className="mt-1 text-[12.5px] text-warning-foreground">
                {tr ? "Aydınlatma metninde iletişim adresi yok. “Profili düzenle” ile ekleyin." : "Your privacy notice has no contact address. Add one with “Edit profile”."}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            <CopyButton value={pageUrl} label={tr ? "Linki kopyala" : "Copy link"} />
            <a href={pageUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-primary hover:bg-primary/10">
              <ExternalLink className="h-3.5 w-3.5" />
              {tr ? "Sayfayı aç" : "Open page"}
            </a>
            <button onClick={() => setEditing(true)} className="cursor-pointer rounded-md px-2 py-1 text-[12px] font-medium text-muted-foreground hover:bg-muted">
              {tr ? "Profili düzenle" : "Edit profile"}
            </button>
          </div>
        </section>
      )}

      {company && (
        <section className="space-y-3">
          <h2 className="label-mono text-muted-foreground">
            {tr ? "İlan linkleri" : "Role links"} · {openJobs.length}
          </h2>
          {hasSamples && (
            <p className="text-[12.5px] text-muted-foreground">
              {tr ? "Örnek ilanlar kariyer sayfasında yayınlanmaz; yalnızca kendi açtığınız ilanlar görünür." : "Sample roles aren't published on your careers page; only roles you create appear."}
            </p>
          )}
          {openJobs.length === 0 && (
            <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">
              {tr ? "Yayında açık ilan yok. " : "No open roles are live. "}
              <Link href="/jobs" className="font-medium text-primary hover:underline">
                {tr ? "İlanlara git" : "Go to jobs"}
              </Link>
            </p>
          )}
          {openJobs.map((job) => {
            const base = `${origin}/c/${company.slug}/${job.id}`;
            return (
              <div key={job.id} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{job.title}</p>
                  <span className="text-xs text-muted-foreground">{t(job.dept)} · {t(job.location)}</span>
                  {!job.description && <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning-foreground">{tr ? "İlan metni boş" : "No job ad text"}</span>}
                </div>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                  {CHANNELS.map((ch) => {
                    const url = ch.key ? `${base}?kaynak=${ch.key}` : base;
                    return (
                      <div key={ch.key || "general"} className="rounded-xl border border-border bg-muted/30 px-3 py-2">
                        <p className="text-[12px] font-semibold">{ch[lang]}</p>
                        <div className="mt-1 flex flex-wrap gap-0.5">
                          <CopyButton value={url} label={tr ? "Kopyala" : "Copy"} />
                          {ch.key === "linkedin" && (
                            <a
                              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-primary hover:bg-primary/10"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                              {tr ? "Paylaş" : "Share"}
                            </a>
                          )}
                          {!ch.key && (
                            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-primary hover:bg-primary/10">
                              <ExternalLink className="h-3.5 w-3.5" />
                              {tr ? "Aç" : "Open"}
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {company && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold tracking-tight">
            <Inbox className="h-4 w-4 text-primary" />
            {tr ? "Son başvurular" : "Latest applications"}
          </h2>
          {applications.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">{tr ? "Kariyer sayfanızdan henüz başvuru gelmedi." : "No applications from your careers page yet."}</p>
          ) : (
            <div className="mt-3 divide-y divide-border/60">
              {applications.map((c) => (
                <Link key={c.id} href={`/candidates?job=${c.jobId}`} className="flex items-center gap-3 py-2.5 hover:bg-muted/40">
                  <Avatar name={c.name} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{c.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.role} · {t(SOURCE_META[c.source] ?? SOURCE_META.careers)} · {formatDate(c.appliedAt, { day: "2-digit", month: "short" }, lang)}
                    </p>
                  </div>
                  {c.aiStatus === "done" ? (
                    <ScoreBadge score={c.score} />
                  ) : (
                    <span className="text-[11px] text-muted-foreground">{c.aiStatus === "error" ? (tr ? "AI hatası" : "AI error") : !(c.notes ?? []).some((n) => n.aiConsent) ? (tr ? "İnceleyin" : "To review") : tr ? "Değerlendiriliyor" : "Screening"}</span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-dashed border-border p-5 text-sm leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">{tr ? "Linkleri nerede kullanabilirim?" : "Where can I use these links?"}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            {tr
              ? "LinkedIn: “Paylaş” ile gönderi olarak paylaşın. İş ilanı oluştururken başvuruları dış bir siteye yönlendirme seçeneği görürseniz LinkedIn linkini oraya yapıştırın."
              : "LinkedIn: share it as a post. If you see an option to send applicants to an external site when posting a job, paste the LinkedIn link there."}
          </li>
          <li>
            {tr
              ? "Kariyer.net: başvurular genellikle Kariyer.net'in kendi sisteminde toplanır. İlan metnine linki ekleyebilir ya da oradan indirdiğiniz CV'leri “CV'leri içe aktar” ile yükleyebilirsiniz."
              : "Kariyer.net: applications are usually collected inside Kariyer.net. Add the link to the ad text, or download the CVs there and use “Import CVs”."}
          </li>
          <li>{tr ? "Her link, başvurunun hangi kanaldan geldiğini adayın “Kaynak” alanına otomatik yazar." : "Each link records which channel the applicant came from in their Source field."}</li>
        </ul>
      </section>
    </div>
  );
}
