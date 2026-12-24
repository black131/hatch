"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  Sparkles,
  RotateCcw,
  CalendarCheck,
  Mail,
  ShieldCheck,
} from "lucide-react";
import appConfig from "@/app.config";
import { Icon } from "@/components/ui/icon";
import { Avatar } from "@/components/app/avatar";
import { ScoreRing, scoreColor } from "@/components/app/score";
import { FlowDemo } from "@/components/marketing/flow-demo";
import { ProductPreview } from "@/components/marketing/marks";
import { useLang } from "@/components/i18n/language-provider";
import { cn } from "@/lib/utils";
import { STAGES, STAGE_META, type Stage } from "@/lib/demo/data";
import type { L } from "@/lib/i18n/config";

/* ─────────────────────────────────────────────────────────────────────────────
   HATCH — landing page.

   Clean, light recruiting-SaaS marketing surface (modeled on Manatal / hireEZ).
   Electric-indigo accent, hairline borders, tabular-num scores, restrained
   motion. Everything user-facing is bilingual { tr, en } and resolved through
   the active language via tt(). All visuals are inline SVG — avatars are SVG
   initials, company marks are inline glyphs, the screening illustration is an
   inline gauge. No photos anywhere.

   Sections, in order:
     nav (in (marketing)/layout.tsx)
     1.  hero — headline + 3 green-check benefits + 2 CTAs + floating kanban preview
     2.  trusted-by — inline-SVG company marks
     3.  stats band
     4.  interactive screening demo — candidate scored → advance a stage → funnel updates
     5.  features grid (six)
     6.  how-it-works (post job → AI screens → interview → hire)
     7.  AI-screening deep dive (score breakdown + skill bars)
     8.  pipeline deep dive (the kanban story)
     9.  who-it's-for use cases
     10. comparison table (spreadsheets+email / generic ATS / Hatch)
     11. metrics band
     12. testimonials (SVG-initial avatars + metric chips)
     13. pricing (3 tiers)
     14. FAQ (7-8)
     15. final CTA
     (footer in layout.tsx)
   ───────────────────────────────────────────────────────────────────────────── */

/* ── Hero benefits — the three green-check promises ─────────────────────────── */
const HERO_BENEFITS: L[] = [
  {
    tr: "Her özgeçmiş ilana göre okunur ve 0-100 arası puanlanır",
    en: "Every resume is read against the role and scored 0-100",
  },
  {
    tr: "Adayları başvurudan işe alıma tek panoda ilerlet",
    en: "Move candidates from applied to hired on one board",
  },
  {
    tr: "Mülakat davetini Meet bağlantısıyla, görüşmeden sonra da kabul ya da ret e-postasını tek tıkla gönder",
    en: "Send the interview invite with its Meet link, then the accept or reject email after the interview, in one click",
  },
];

/* ── Stats band — facts about the product (no usage claims) ─────────────────── */
const STAT_BAND: { value: string; label: L }[] = [
  { value: "0-100", label: { tr: "özgeçmiş uyum puanı", en: "resume fit score" } },
  { value: "5", label: { tr: "işe alım aşaması", en: "hiring stages" } },
  { value: "PDF · DOCX", label: { tr: "okunan CV biçimleri", en: "supported CV formats" } },
  { value: "TR · EN", label: { tr: "arayüz dili", en: "interface languages" } },
];

/* ── How-it-works steps (post job → AI screens → interview → hire) ───────────── */
const HOW_STEPS: { n: string; icon: string; title: L; body: L }[] = [
  {
    n: "01",
    icon: "briefcase",
    title: { tr: "İlanı yayınla", en: "Post the job" },
    body: {
      tr: "Kariyer sayfanı aç, ilanını yayınla. Başvurular doğrudan aday panona düşer.",
      en: "Open your careers page and publish the role. Applications land straight on your candidate board.",
    },
  },
  {
    n: "02",
    icon: "sparkles",
    title: { tr: "Yapay zekâ puanlar", en: "AI screens" },
    body: {
      tr: "Her özgeçmiş ilana göre okunur, becerilere göre puanlanır ve en uygun adaylar öne çıkar.",
      en: "Every resume is read against the role, scored with a skill breakdown, and the strongest surface.",
    },
  },
  {
    n: "03",
    icon: "calendar-check",
    title: { tr: "Mülakat planla", en: "Interview" },
    body: {
      tr: "Tarihi seç, Meet bağlantısını ekle. Aday takvim dosyasıyla birlikte davet e-postasını alır.",
      en: "Pick the date and add a Meet link. The candidate gets the invite email with a calendar file.",
    },
  },
  {
    n: "04",
    icon: "check-check",
    title: { tr: "İşe al", en: "Hire" },
    body: {
      tr: "Görüşmeden sonra kararını ver, kabul ya da ret e-postasını gönder. Notlar ve geçmiş tek aday kartında kalır.",
      en: "Decide after the interview and send the accept or reject email. Notes and history stay on one candidate card.",
    },
  },
];

/* ── AI-screening deep-dive — a worked example candidate ────────────────────── */
const SCREEN_EXAMPLE = {
  name: "Elif Yıldız",
  role: { tr: "Satış Uzmanı", en: "Sales Specialist" } as L,
  score: 91,
  skills: [
    { label: { tr: "Satış deneyimi", en: "Sales experience" } as L, value: 93 },
    { label: { tr: "Müşteri ilişkileri", en: "Customer relations" } as L, value: 90 },
    { label: { tr: "Raporlama", en: "Reporting" } as L, value: 84 },
    { label: { tr: "İletişim", en: "Communication" } as L, value: 92 },
  ],
  signals: [
    { tr: "5 yıllık B2B satış deneyimi ilanın şartını karşılıyor", en: "5 years of B2B sales meets the role's requirement" } as L,
    { tr: "Sanayi müşterilerine yönelik bayi ağını yönetmiş", en: "Managed a dealer network serving industrial customers" } as L,
    { tr: "Excel ve CRM ile haftalık satış raporu hazırlıyor", en: "Prepares weekly sales reports with Excel and a CRM" } as L,
  ],
};

const SCREEN_POINTS: L[] = [
  { tr: "İlanın gereksinimlerine göre puanlama", en: "Scoring against the role's requirements" },
  { tr: "Beceri ve deneyim bazında açıklamalı kırılım", en: "Explained breakdown across skills and experience" },
  { tr: "Puanın nedeni yazılı; karar her zaman sende", en: "The reason behind every score is written out; the decision is always yours" },
  { tr: "Birden fazla CV'yi aynı anda yükle", en: "Upload several CVs at once" },
];

/* ── Pipeline deep-dive points ──────────────────────────────────────────────── */
const PIPELINE_POINTS: L[] = [
  { tr: "Başvuru → Eleme → Mülakat → Teklif → İşe alım", en: "Applied → Screening → Interview → Offer → Hired" },
  { tr: "Her sütun puana göre sıralı; en uygun adaylar hep üstte", en: "Each column sorted by score; the best always on top" },
  { tr: "Adayı tek tıkla bir aşama ilerlet ya da geri al", en: "Advance or move back a candidate one stage in a click" },
  { tr: "Notlar, CV ve gönderilen e-postalar tek aday kartında", en: "Notes, the CV and sent emails on one candidate card" },
];

/* ── Who Hatch is for — use-case cards ──────────────────────────────────────── */
const USE_CASES: { icon: string; title: L; body: L; wide?: boolean }[] = [
  {
    icon: "shield-check",
    wide: true,
    title: { tr: "OSGB'ler ve iş sağlığı ve güvenliği firmaları", en: "Occupational health and safety firms" },
    body: {
      tr: "İş güvenliği uzmanı (A, B, C sınıfı), işyeri hekimi ve diğer sağlık personeli için hazır ilan şablonlarıyla başla. Belgeyi zorunlu tut; CV'sinde belgesi görünmeyen aday düşük puan alır ve nedeni yazılır.",
      en: "Start from ready-made roles for safety specialists (class A, B, C), workplace physicians and health staff. Mark the certificate as required: a CV that doesn't show it scores low, with the reason written out.",
    },
  },
  {
    icon: "building-2",
    title: { tr: "Sanayi ve üretim işletmeleri", en: "Industrial and manufacturing firms" },
    body: {
      tr: "Üretim, depo, satış gibi çok başvuru gelen pozisyonlarda CV'leri puana göre sıraya koy.",
      en: "For roles that draw many applications, like production, warehouse and sales, rank CVs by score.",
    },
  },
  {
    icon: "rocket",
    title: { tr: "Küçük ve orta ölçekli şirketler", en: "Small and mid-sized companies" },
    body: {
      tr: "Ayrı bir İK yazılımı almadan başvuruları, mülakatları ve e-postaları tek yerden yönet.",
      en: "Manage applications, interviews and emails in one place without a separate HR suite.",
    },
  },
  {
    icon: "users",
    title: { tr: "İnsan kaynakları uzmanları", en: "HR specialists" },
    body: {
      tr: "Tablo ve e-posta kalabalığından çık. Her adayın notu, CV'si ve geçmişi kartında.",
      en: "Leave the spreadsheet and inbox pile behind. Every candidate's notes, CV and history on one card.",
    },
  },
  {
    icon: "briefcase",
    title: { tr: "İşe alım danışmanlığı yapanlar", en: "Recruitment consultants" },
    body: {
      tr: "Her ilanı ayrı yönet, gelen adayları puanla ve kabul ya da ret yanıtını hızlıca ilet.",
      en: "Manage each role separately, score incoming candidates and send accept or reject replies fast.",
    },
  },
];

/* ── Comparison table rows (spreadsheets+email / generic ATS / Hatch) ───────── */
type CompareValue = boolean | L | string;
const COMPARE: { feature: L; manual: CompareValue; hatch: CompareValue }[] = [
  { feature: { tr: "Yapay zekâ uyum puanı", en: "AI fit score" }, manual: false, hatch: true },
  { feature: { tr: "Özgeçmişi okuyup özetleme", en: "Reading and summarising resumes" }, manual: { tr: "Elle", en: "By hand" }, hatch: true },
  { feature: { tr: "Aday panosu (kanban)", en: "Candidate board (kanban)" }, manual: false, hatch: true },
  { feature: { tr: "Mülakat daveti ve takvim dosyası", en: "Interview invite and calendar file" }, manual: { tr: "E-posta gidiş-gelişi", en: "Email back-and-forth" }, hatch: true },
  { feature: { tr: "Kabul ve ret e-postası", en: "Accept and reject emails" }, manual: { tr: "Her seferinde yazılır", en: "Written each time" }, hatch: { tr: "Tek tıkla", en: "One click" } },
  { feature: { tr: "Kariyer sayfası", en: "Careers page" }, manual: false, hatch: true },
  { feature: { tr: "İşe alım analitiği", en: "Hiring analytics" }, manual: false, hatch: true },
  { feature: { tr: "Kurulum süresi", en: "Time to set up" }, manual: { tr: "Sürekli", en: "Ongoing" }, hatch: { tr: "Dakikalar", en: "Minutes" } },
];

/* ── Collaboration / scheduling / analytics highlight cards ─────────────────── */
const HIGHLIGHTS: { icon: typeof Mail; title: L; body: L }[] = [
  {
    icon: Mail,
    title: { tr: "Kabul ve ret e-postası", en: "Accept and reject emails" },
    body: { tr: "Mülakattan sonra sonucu adaya hazır, nazik bir e-postayla tek tıkla bildir.", en: "After the interview, tell the candidate the result in one click with a ready, courteous email." },
  },
  {
    icon: CalendarCheck,
    title: { tr: "Mülakat planlama", en: "Interview scheduling" },
    body: { tr: "Tarih, süre ve görüşmeciyi gir. Davet Türkiye saatiyle gider, aday tek tıkla takvimine ekler.", en: "Enter the date, length and interviewer. The invite goes out in local time and the candidate adds it in one click." },
  },
  {
    icon: ShieldCheck,
    title: { tr: "Verilerin sana özel", en: "Your data stays yours" },
    body: { tr: "Aday kayıtlarını yalnızca senin hesabın görür. Hangi verinin hangi hizmete gittiği KVKK metninde açıkça yazar.", en: "Only your account sees your candidate records. The privacy notice says plainly which data goes to which service." },
  },
];

/* ─────────────────────────────────────────────────────────────────────────────
   Interactive inline demo: a single candidate row. The visitor screens them
   (the AI match score counts up), then advances them through the pipeline one
   stage at a time. The hiring funnel on the right re-weights live as the
   candidate moves — pure useState, no deps.
   ───────────────────────────────────────────────────────────────────────────── */
const DEMO_CANDIDATE = {
  name: "Mehmet Kaya",
  role: { tr: "Satış Uzmanı", en: "Sales Specialist" } as L,
  score: 88,
};

/* Base funnel weights (per stage) before our demo candidate is counted in. */
const BASE_FUNNEL: Record<Stage, number> = {
  applied: 247,
  screening: 95,
  interview: 37,
  offer: 10,
  hired: 6,
};

function InlineScreeningDemo() {
  const { t, lang } = useLang();
  const tt = (v: L) => v[lang];

  // -1 = not screened yet; otherwise an index into STAGES the candidate sits at.
  const [screened, setScreened] = useState(false);
  const [stageIdx, setStageIdx] = useState(0); // 0 = applied
  const [score, setScore] = useState(0);

  // Count the AI match score up when the visitor screens the candidate.
  function screen() {
    if (screened) return;
    setScreened(true);
    const target = DEMO_CANDIDATE.score;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 850);
      setScore(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function advance() {
    if (!screened) {
      screen();
      return;
    }
    setStageIdx((i) => Math.min(i + 1, STAGES.length - 1));
  }

  function reset() {
    setScreened(false);
    setScore(0);
    setStageIdx(0);
  }

  const currentStage = STAGES[stageIdx];
  const atEnd = stageIdx === STAGES.length - 1;

  // The hiring funnel re-weights: as our candidate advances, they're counted
  // into the stage they've reached (and every earlier stage they passed).
  const funnelData = useMemo(() => {
    return STAGES.map((s, i) => {
      const reachedByCandidate = screened && i <= stageIdx;
      const value = BASE_FUNNEL[s] + (reachedByCandidate ? 1 : 0);
      const pct = Math.round((value / (BASE_FUNNEL.applied + 1)) * 100);
      return { stage: s, value, pct, hot: reachedByCandidate };
    });
  }, [screened, stageIdx]);

  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      {/* Left: the candidate + screening controls */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-pop sm:p-6">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
            <Sparkles className="h-3 w-3" />
            {lang === "tr" ? "Örnek aday · AI puanı" : "Sample candidate · AI score"}
          </span>
          <button
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            {lang === "tr" ? "Sıfırla" : "Reset"}
          </button>
        </div>

        {/* Candidate row with the score ring */}
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
          <Avatar name={DEMO_CANDIDATE.name} size={48} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold leading-tight">{DEMO_CANDIDATE.name}</p>
            <p className="truncate text-xs text-muted-foreground">{tt(DEMO_CANDIDATE.role)}</p>
            <span className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: STAGE_META[currentStage].color }} />
              {t(STAGE_META[currentStage].label)}
            </span>
          </div>
          {screened ? (
            <ScoreRing score={score} size={66} />
          ) : (
            <span className="grid h-[66px] w-[66px] place-items-center rounded-full border-2 border-dashed border-border text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {lang === "tr" ? "puansız" : "unscored"}
            </span>
          )}
        </div>

        {/* Skill breakdown appears once screened */}
        {screened && (
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 pop-in">
            {SCREEN_EXAMPLE.skills.map((s) => (
              <div key={tt(s.label)}>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="font-medium">{tt(s.label)}</span>
                  <span className="tnum text-muted-foreground">{s.value}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${s.value}%`, background: scoreColor(s.value) }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* The single action button drives the whole flow */}
        <button
          onClick={advance}
          disabled={atEnd}
          className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary py-2.5 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {!screened
            ? lang === "tr" ? "Yapay zekâ ile puanla" : "Screen with AI"
            : atEnd
              ? lang === "tr" ? "İşe alındı 🎉" : "Hired 🎉"
              : lang === "tr" ? "Bir aşama ilerlet" : "Advance one stage"}
          {screened && !atEnd && <ArrowRight className="h-4 w-4" />}
          {!screened && <Sparkles className="h-4 w-4" />}
        </button>

        {/* Pipeline progress dots */}
        <div className="mt-5">
          <p className="label-mono mb-2 text-muted-foreground">{lang === "tr" ? "Süreç ilerlemesi" : "Progress"}</p>
          <div className="flex items-center gap-1">
            {STAGES.map((s, i) => {
              const reached = screened && i <= stageIdx;
              return (
                <div key={s} className="flex flex-1 flex-col items-center gap-1">
                  <span
                    className={cn("h-2 w-full rounded-full transition-all duration-500", reached && "pop-in")}
                    style={{ background: reached ? STAGE_META[s].color : "var(--color-muted)" }}
                  />
                  <span className={cn("text-[9px] font-medium transition-colors", reached ? "text-foreground" : "text-muted-foreground")}>
                    {t(STAGE_META[s].label)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: the live hiring funnel that re-weights as the candidate moves */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-display text-[15px] font-semibold tracking-tight">
              {lang === "tr" ? "İşe alım hunisi (örnek veri)" : "Hiring funnel (sample data)"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {lang === "tr" ? "Aday ilerledikçe canlı güncellenir" : "Updates live as the candidate moves"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
            {funnelData[STAGES.length - 1].pct}%
            <span className="font-normal">{lang === "tr" ? "işe alım oranı" : "hire rate"}</span>
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {funnelData.map((f) => {
            const meta = STAGE_META[f.stage];
            return (
              <div key={f.stage}>
                <div className="mb-1 flex items-center justify-between text-[12.5px]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                    {t(meta.label)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {f.hot && (
                      <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-primary">
                        {DEMO_CANDIDATE.name.split(" ")[0]}
                      </span>
                    )}
                    <span className="tnum text-muted-foreground">{f.value}</span>
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${Math.max(f.pct, 4)}%`, background: meta.color, opacity: f.hot ? 1 : 0.55 }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
          {!screened
            ? lang === "tr"
              ? "Soldaki adayı yapay zekâ ile puanla — huni canlı güncellenecek."
              : "Screen the candidate on the left — the funnel will update live."
            : atEnd
              ? lang === "tr"
                ? `${DEMO_CANDIDATE.name.split(" ")[0]} işe alındı. Başvurudan işe alıma tek akış, hepsi izlenebilir.`
                : `${DEMO_CANDIDATE.name.split(" ")[0]} is hired. One flow from application to hire, all traceable.`
              : lang === "tr"
                ? "Adayı ilerlettikçe her aşamadaki sayım yeniden ağırlıklanır."
                : "As the candidate advances, each stage's count re-weights."}
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   The page.
   ───────────────────────────────────────────────────────────────────────────── */
export default function LandingPage() {
  const { t, lang } = useLang();
  const m = appConfig.marketing;
  const tt = (v: L) => v[lang];

  const sectionCopy = {
    demoTitle: { tr: "Bir adayın işe alıma yolculuğu", en: "Watch a candidate become a hire" } as L,
    demoSub: {
      tr: "Yapay zekâ puanlasın, sen adayı ilerlet. Huni gözünün önünde değişsin; aşağıdaki aday ve sayılar örnektir.",
      en: "AI scores, you advance the candidate. The funnel reshapes before your eyes; the candidate and numbers below are samples.",
    } as L,
    featuresTitle: { tr: "İşe almak için ihtiyacın olan her şey", en: "Everything you need to hire" } as L,
    featuresSub: {
      tr: "Puanlamadan e-postaya, kariyer sayfasından analitiğe — tek panel.",
      en: "From screening to offer, careers page to analytics — in one panel.",
    } as L,
    howTitle: { tr: "Dört adımda işe al", en: "Hire in four steps" } as L,
    howSub: {
      tr: "İlanı yayınla, yapay zekâ puanlasın, mülakatı planla, kararını ver. İk-Mete aradaki işleri toparlar.",
      en: "Post the role, let AI screen, schedule the interview, hire. İk-Mete handles everything in between.",
    } as L,
    screenTitle: { tr: "Yapay zekâ puanı, açıklamasıyla", en: "AI screening, made explainable" } as L,
    screenSub: {
      tr: "Her puan bir açıklamayla gelir: neden bu puan, hangi şartlar karşılandı. Aşağıdaki aday örnektir.",
      en: "Every score comes with a breakdown — why this number, which criteria were met.",
    } as L,
    pipelineTitle: { tr: "Tüm süreç tek bakışta", en: "Your whole pipeline at a glance" } as L,
    pipelineSub: {
      tr: "Adayları aşamalar arasında ilerlet. Hiçbir başvuru gözden kaçmaz. Görünen adaylar örnektir.",
      en: "Move candidates across stages. No application ever slips.",
    } as L,
    useCasesTitle: { tr: "İk-Mete kimler için?", en: "Who İk-Mete is for" } as L,
    useCasesSub: { tr: "Az sayıda kişiyle çok başvuru yöneten herkes için.", en: "A flow for every team that hires." } as L,
    compareTitle: { tr: "Neden İk-Mete?", en: "Why İk-Mete?" } as L,
    compareSub: {
      tr: "Tablo ve e-postayla yürüttüğün işe alım süreciyle karşılaştır.",
      en: "Compared to hiring run on spreadsheets and email.",
    } as L,
    pricingTitle: { tr: "Test sürecinde ücretsiz", en: "Free during the test phase" } as L,
    pricingSub: { tr: "Şimdilik ödeme sistemi yok. Geri bildirimlerinize göre fiyatı birlikte belirleyeceğiz.", en: "There is no payment system yet. We will set pricing together, based on your feedback." } as L,
    faqTitle: { tr: "Sıkça sorulanlar", en: "Frequently asked" } as L,
    faqSub: { tr: "Başlamadan önce en çok merak edilenler.", en: "What people ask before they start." } as L,
    ctaTitle: { tr: "Bir sonraki işe alımını bugün başlat", en: "Start your next hire today" } as L,
    ctaSub: {
      tr: "Ücretsiz hesap aç, ilk ilanını yayınla ve ilk CV'yi puanla.",
      en: "Create a free account, publish your first role and score the first CV.",
    } as L,
    liveFlow: { tr: "Canlı akış", en: "Live flow" } as L,
    screenEyebrow: { tr: "Yapay zekâ puanı", en: "AI screening" } as L,
    pipelineEyebrow: { tr: "Aday panosu", en: "Pipeline" } as L,
  };

  return (
    <>
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10" style={{ background: "var(--grad-hero)" }} aria-hidden />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Left copy */}
          <div className="stagger">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-pill">
              <span className="h-1.5 w-1.5 rounded-full bg-primary pulse-dot" />
              {t(m.badge)}
            </span>
            <h1 className="mt-5 max-w-xl font-display text-[40px] font-extrabold leading-[1.03] tracking-[-0.03em] sm:text-[56px]">
              {t(m.heroTitle)}{" "}
              <span className="bg-gradient-to-br from-[oklch(58%_0.18_262)] to-[oklch(50%_0.2_300)] bg-clip-text text-transparent">
                {t(m.heroAccent)}
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-muted-foreground">{t(m.heroSubtitle)}</p>

            <ul className="mt-6 space-y-2.5">
              {HERO_BENEFITS.map((b) => (
                <li key={tt(b)} className="flex items-start gap-2.5 text-[15px]">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success/12 text-success">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {tt(b)}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
              >
                {t(m.heroCtaPrimary)} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-[15px] font-semibold text-foreground shadow-pill transition-colors hover:bg-muted"
              >
                {t(m.heroCtaSecondary)}
              </Link>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              {lang === "tr"
                ? "Kredi kartı gerekmez · Test sürecinde ücretsiz"
                : "No credit card · Free during the test phase"}
            </p>
          </div>

          {/* Right floating product preview — the pipeline kanban */}
          <div className="relative animate-float-up lg:pl-4">
            <div className="absolute -left-6 -top-6 -z-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl drift" aria-hidden />
            <div className="absolute -bottom-8 -right-4 -z-10 h-44 w-44 rounded-full bg-[oklch(60%_0.18_300)]/10 blur-3xl" aria-hidden />
            <ProductPreview />
            {/* a small floating "AI scored" chip for life */}
            <div className="absolute -bottom-4 left-4 hidden items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-pop sm:flex">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-success/12 text-success">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div className="leading-tight">
                <p className="text-[11px] font-semibold">{lang === "tr" ? "Yapay zekâ puanladı" : "AI scored"}</p>
                <p className="text-[9.5px] text-muted-foreground">{lang === "tr" ? "en uygunlar üstte" : "best matches on top"}</p>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* ── STATS BAND ────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-soft sm:grid-cols-4">
          {STAT_BAND.map((s) => (
            <div key={s.value} className="bg-card px-5 py-8 text-center">
              <p className="font-display text-3xl font-extrabold tracking-tight">{s.value}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">{tt(s.label)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── INTERACTIVE SCREENING DEMO ────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="label-mono text-primary">{tt(sectionCopy.liveFlow)}</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.demoTitle)}</h2>
          <p className="mt-3 text-muted-foreground">{tt(sectionCopy.demoSub)}</p>
        </div>
        <div className="mt-12">
          <InlineScreeningDemo />
        </div>

        {/* a second, scripted flow demo (the existing component) for variety */}
        <div className="mt-16 grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="label-mono text-primary">{lang === "tr" ? "Adım adım" : "Step by step"}</p>
            <h3 className="mt-2 max-w-md font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {lang === "tr" ? "Başvurudan işe alıma, kontrol sende" : "From applied to hired, you stay in control"}
            </h3>
            <p className="mt-3 max-w-md text-muted-foreground">
              {lang === "tr"
                ? "Yapay zekâ sıralar ve önerir; her aşamada kararı sen verirsin. Örnek adayı aşama aşama ilerlet."
                : "AI ranks and recommends; you decide at every stage. Advance the sample candidate stage by stage."}
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {m.stats.slice(0, 3).map((s) => (
                <div key={s.value} className="rounded-xl border border-border bg-card p-3 shadow-soft">
                  <p className="tnum text-xl font-bold leading-none">{s.value}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{t(s.label)}</p>
                </div>
              ))}
            </div>
          </div>
          <FlowDemo />
        </div>
      </section>

      {/* ── FEATURES ──────────────────────────────────────────────────────── */}
      <section id="features" className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.featuresTitle)}</h2>
            <p className="mt-3 text-muted-foreground">{tt(sectionCopy.featuresSub)}</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {m.features.map((f) => (
              <div key={tt(f.title)} className="group rounded-2xl border border-border bg-card p-6 shadow-soft transition-shadow hover:shadow-pop">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon name={f.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold tracking-tight">{t(f.title)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(f.body)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────────────────────── */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.howTitle)}</h2>
          <p className="mt-3 text-muted-foreground">{tt(sectionCopy.howSub)}</p>
        </div>
        <div className="relative mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {HOW_STEPS.map((s, i) => (
            <div key={s.n} className="relative rounded-2xl border border-border bg-card p-6 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon name={s.icon} className="h-5 w-5" />
                </span>
                <span className="font-display text-3xl font-extrabold text-primary/15">{s.n}</span>
              </div>
              <h3 className="mt-4 font-semibold tracking-tight">{tt(s.title)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{tt(s.body)}</p>
              {i < HOW_STEPS.length - 1 && (
                <span className="absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 place-items-center rounded-full border border-border bg-card text-muted-foreground lg:grid">
                  <ArrowRight className="h-3 w-3" />
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── AI-SCREENING DEEP DIVE ────────────────────────────────────────── */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="label-mono text-primary">{tt(sectionCopy.screenEyebrow)}</p>
              <h2 className="mt-2 max-w-md font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.screenTitle)}</h2>
              <p className="mt-3 max-w-md text-muted-foreground">{tt(sectionCopy.screenSub)}</p>
              <ul className="mt-6 space-y-2.5">
                {SCREEN_POINTS.map((p) => (
                  <li key={tt(p)} className="flex items-start gap-2.5 text-[15px]">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {tt(p)}
                  </li>
                ))}
              </ul>
            </div>

            {/* Worked-example screening card */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-pop sm:p-6">
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <Avatar name={SCREEN_EXAMPLE.name} size={48} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold leading-tight">{SCREEN_EXAMPLE.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{tt(SCREEN_EXAMPLE.role)}</p>
                </div>
                <ScoreRing score={SCREEN_EXAMPLE.score} size={62} />
              </div>

              <div className="mt-4 space-y-2.5">
                {SCREEN_EXAMPLE.skills.map((s) => (
                  <div key={tt(s.label)}>
                    <div className="mb-1 flex items-center justify-between text-[12.5px]">
                      <span className="font-medium">{tt(s.label)}</span>
                      <span className="tnum text-muted-foreground">{s.value}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full" style={{ width: `${s.value}%`, background: scoreColor(s.value) }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-border pt-4">
                <p className="label-mono mb-2 text-muted-foreground">{lang === "tr" ? "Neden bu skor" : "Why this score"}</p>
                <ul className="space-y-1.5">
                  {SCREEN_EXAMPLE.signals.map((sig) => (
                    <li key={tt(sig)} className="flex items-start gap-2 text-[12.5px] text-muted-foreground">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                      {tt(sig)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PIPELINE DEEP DIVE ────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:[&>*:first-child]:order-2">
          <div>
            <p className="label-mono text-primary">{tt(sectionCopy.pipelineEyebrow)}</p>
            <h2 className="mt-2 max-w-md font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.pipelineTitle)}</h2>
            <p className="mt-3 max-w-md text-muted-foreground">{tt(sectionCopy.pipelineSub)}</p>
            <ul className="mt-6 space-y-2.5">
              {PIPELINE_POINTS.map((p) => (
                <li key={tt(p)} className="flex items-start gap-2.5 text-[15px]">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {tt(p)}
                </li>
              ))}
            </ul>
          </div>
          {/* A static mini-kanban illustration (the product preview) */}
          <div className="relative">
            <div className="absolute right-0 -top-6 lg:-right-6 -z-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" aria-hidden />
            <ProductPreview />
          </div>
        </div>
      </section>

      {/* ── HIGHLIGHT STRIP (collaboration / scheduling / security) ───────── */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-5 sm:grid-cols-3">
            {HIGHLIGHTS.map((h) => {
              const I = h.icon;
              return (
                <div key={tt(h.title)} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                    <I className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold tracking-tight">{tt(h.title)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{tt(h.body)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── USE CASES ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.useCasesTitle)}</h2>
          <p className="mt-3 text-muted-foreground">{tt(sectionCopy.useCasesSub)}</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {USE_CASES.map((u) => (
            <div key={tt(u.title)} className={cn("rounded-2xl border border-border bg-card p-6 shadow-soft", u.wide && "sm:col-span-2 lg:col-span-4")}>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon name={u.icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-semibold tracking-tight">{tt(u.title)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{tt(u.body)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── COMPARISON TABLE ──────────────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.compareTitle)}</h2>
          <p className="mt-3 text-muted-foreground">{tt(sectionCopy.compareSub)}</p>
        </div>
        <div className="mt-12 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-5 py-4 text-left font-medium text-muted-foreground"></th>
                  <th className="px-5 py-4 text-center font-medium text-muted-foreground">
                    {lang === "tr" ? "Tablo + e-posta" : "Spreadsheets + email"}
                  </th>
                  <th className="bg-primary/[0.04] px-5 py-4 text-center">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                      <Sparkles className="h-4 w-4" />
                      {appConfig.name}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((row, i) => (
                  <tr key={tt(row.feature)} className={cn("border-b border-border/60 last:border-0", i % 2 === 1 && "bg-muted/20")}>
                    <td className="px-5 py-3.5 font-medium">{tt(row.feature)}</td>
                    <CompareCell value={row.manual} lang={lang} />
                    <CompareCell value={row.hatch} lang={lang} highlight />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── PRICING (no payments yet) ────────────────────────────────────── */}
      <section id="pricing" className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-3xl px-5 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.pricingTitle)}</h2>
            <p className="mt-3 text-muted-foreground">{tt(sectionCopy.pricingSub)}</p>
          </div>
          <div className="mt-10 rounded-2xl border border-primary/40 bg-card p-7 shadow-pop ring-1 ring-primary/20 sm:p-9">
            <ul className="grid gap-3 text-[15px] sm:grid-cols-2">
              {(lang === "tr"
                ? ["Kariyer sayfası ve ilan yayınlama", "CV yükleme ve yapay zekâ puanı", "Aday panosu ve notlar", "Mülakat daveti ve takvim dosyası", "Kabul ve ret e-postası", "Analitik"]
                : ["Careers page and job posting", "CV upload and AI score", "Candidate board and notes", "Interview invite and calendar file", "Accept and reject emails", "Analytics"]
              ).map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-success/12 text-success">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            <Link
              href="/signup"
              className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
            >
              {t(m.heroCtaPrimary)}
            </Link>
            <p className="mt-4 text-center text-xs text-muted-foreground">
              {lang === "tr"
                ? "Ücretli planlar yayına geçmeden önce duyurulur. Test sürecinde sizden ödeme alınmaz."
                : "Paid plans are announced before launch. You are not charged during the test phase."}
            </p>
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <section id="faq" className="mx-auto max-w-3xl px-5 py-20">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.faqTitle)}</h2>
          <p className="mt-3 text-muted-foreground">{tt(sectionCopy.faqSub)}</p>
        </div>
        <div className="mt-10 space-y-3">
          {m.faq.map((f) => (
            <details key={t(f.q)} className="group rounded-xl border border-border bg-card px-5 py-4 shadow-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {t(f.q)}
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors group-open:border-primary group-open:bg-primary group-open:text-primary-foreground">
                  <Plus className="h-3.5 w-3.5 group-open:hidden" />
                  <Minus className="hidden h-3.5 w-3.5 group-open:block" />
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(f.a)}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── FINAL CTA ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card px-8 py-16 text-center shadow-pop">
          <div className="pointer-events-none absolute inset-0 -z-10" style={{ background: "var(--grad-hero)" }} aria-hidden />
          <span className="pointer-events-none absolute -left-10 top-0 -z-10 h-48 w-48 rounded-full bg-primary/10 blur-3xl drift" aria-hidden />
          <div className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-pill">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="h-3 w-3" />
            </span>
            <span>{lang === "tr" ? "Yapay zekâ destekli işe alım" : "AI-powered hiring"}</span>
          </div>
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{tt(sectionCopy.ctaTitle)}</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{tt(sectionCopy.ctaSub)}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 text-[15px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
            >
              {t(m.heroCtaPrimary)} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-card px-7 text-[15px] font-semibold text-foreground shadow-pill transition-colors hover:bg-muted"
            >
              {t(m.heroCtaSecondary)}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

/* ── Comparison-table cell — renders a check, a dash, or a text value ──────── */
function CompareCell({
  value,
  lang,
  highlight = false,
}: {
  value: boolean | L | string;
  lang: "tr" | "en";
  highlight?: boolean;
}) {
  const text = typeof value === "string" ? value : typeof value === "object" ? value[lang] : null;
  return (
    <td className={cn("px-5 py-3.5 text-center", highlight && "bg-primary/[0.04]")}>
      {typeof value === "boolean" ? (
        value ? (
          <span
            className={cn(
              "mx-auto grid h-5 w-5 place-items-center rounded-full",
              highlight ? "bg-primary text-primary-foreground" : "bg-success/12 text-success",
            )}
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        ) : (
          <span className="mx-auto grid h-5 w-5 place-items-center rounded-full bg-muted text-muted-foreground">
            <Minus className="h-3 w-3" />
          </span>
        )
      ) : (
        <span className={cn("text-[13px] font-medium", highlight ? "text-primary" : "text-muted-foreground")}>{text}</span>
      )}
    </td>
  );
}
