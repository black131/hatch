"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  Quote,
  Star,
  Sparkles,
  RotateCcw,
  CalendarCheck,
  Users,
  ShieldCheck,
  Clock,
} from "lucide-react";
import appConfig from "@/app.config";
import { Icon } from "@/components/ui/icon";
import { Avatar } from "@/components/app/avatar";
import { ScoreBadge, ScoreRing, scoreColor } from "@/components/app/score";
import { FlowDemo } from "@/components/marketing/flow-demo";
import { ProductPreview, CompanyMark } from "@/components/marketing/marks";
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
    tr: "Her özgeçmiş ilana göre 0-100 uyum skoruyla okunur",
    en: "Every resume is read against the role with a 0-100 match score",
  },
  {
    tr: "Adayları tek bir pipeline'da başvurudan işe alıma sürükle",
    en: "Drag candidates through one pipeline, applied to hired",
  },
  {
    tr: "Mülakatı planla, ekiple skorla ve günler değil saatler içinde işe al",
    en: "Schedule the interview, score with your team, hire in hours not days",
  },
];

/* ── Trusted-by company names (inline-SVG marks live in marks.tsx) ──────────── */
const TRUSTED = ["Northwind", "Parable", "Formwork", "Cedarworks", "Lumen", "Harvest", "Brightline", "Meridian"];

/* ── Stats band — quick proof numbers ───────────────────────────────────────── */
const STAT_BAND: { value: string; label: L }[] = [
  { value: "-50%", label: { tr: "işe alım süresi", en: "time-to-hire" } },
  { value: "5x", label: { tr: "daha hızlı eleme", en: "faster screening" } },
  { value: "94%", label: { tr: "skor isabeti", en: "score accuracy" } },
  { value: "12K+", label: { tr: "elenen aday", en: "candidates screened" } },
];

/* ── How-it-works steps (post job → AI screens → interview → hire) ───────────── */
const HOW_STEPS: { n: string; icon: string; title: L; body: L }[] = [
  {
    n: "01",
    icon: "briefcase",
    title: { tr: "İlanı yayınla", en: "Post the job" },
    body: {
      tr: "Markalı kariyer sayfanı saniyeler içinde aç. Başvurular doğrudan pipeline'a düşer.",
      en: "Open your branded careers page in seconds. Applications land straight in the pipeline.",
    },
  },
  {
    n: "02",
    icon: "sparkles",
    title: { tr: "AI eler", en: "AI screens" },
    body: {
      tr: "Her özgeçmiş ilana göre okunur, beceri kırılımıyla puanlanır ve en güçlüler öne çıkar.",
      en: "Every resume is read against the role, scored with a skill breakdown, and the strongest surface.",
    },
  },
  {
    n: "03",
    icon: "calendar-check",
    title: { tr: "Mülakat planla", en: "Interview" },
    body: {
      tr: "Takvimini bağla, uygun saatleri paylaş ve adayı tek tıkla davet et. Çakışma yok.",
      en: "Connect your calendar, share open slots and invite the candidate in one click. No conflicts.",
    },
  },
  {
    n: "04",
    icon: "check-check",
    title: { tr: "İşe al", en: "Hire" },
    body: {
      tr: "Ekiple skorla, teklifi hazırla ve kararı ver. Tüm geçmiş tek bir aday kartında.",
      en: "Score with your team, draft the offer and decide. The whole history on one candidate card.",
    },
  },
];

/* ── AI-screening deep-dive — a worked example candidate ────────────────────── */
const SCREEN_EXAMPLE = {
  name: "Maya Rodriguez",
  role: { tr: "Kıdemli Frontend Mühendisi", en: "Senior Frontend Engineer" } as L,
  score: 94,
  skills: [
    { label: { tr: "React / TS", en: "React / TS" } as L, value: 96 },
    { label: { tr: "Sistem tasarımı", en: "System design" } as L, value: 90 },
    { label: { tr: "Liderlik", en: "Leadership" } as L, value: 88 },
    { label: { tr: "İletişim", en: "Communication" } as L, value: 95 },
  ],
  signals: [
    { tr: "8 yıllık deneyim ilanın kıdem eşiğini aşıyor", en: "8 years of experience clears the seniority bar" } as L,
    { tr: "İki SaaS ürününü sıfırdan ölçeklendirmiş", en: "Scaled two SaaS products from zero" } as L,
    { tr: "Tasarım sistemleri ve erişilebilirlikte güçlü", en: "Strong in design systems and accessibility" } as L,
  ],
};

const SCREEN_POINTS: L[] = [
  { tr: "İlanın gereksinimlerine göre bağlamsal skorlama", en: "Contextual scoring against the role's requirements" },
  { tr: "Beceri, deneyim ve uyum bazında şeffaf kırılım", en: "Transparent breakdown across skills, experience and fit" },
  { tr: "Önyargıyı azaltan, açıklanabilir sinyaller", en: "Explainable signals that reduce bias" },
  { tr: "Toplu eleme — yüzlerce özgeçmiş saniyeler içinde", en: "Bulk screening — hundreds of resumes in seconds" },
];

/* ── Pipeline deep-dive points ──────────────────────────────────────────────── */
const PIPELINE_POINTS: L[] = [
  { tr: "Başvuru → Eleme → Mülakat → Teklif → İşe alım", en: "Applied → Screening → Interview → Offer → Hired" },
  { tr: "Her sütun skora göre sıralı; en iyiler hep üstte", en: "Each column sorted by score; the best always on top" },
  { tr: "Adayı tek tıkla bir aşama ilerlet ya da geri al", en: "Advance or move back a candidate one stage in a click" },
  { tr: "Aşamaya özel skorkartlar ve otomasyonlar", en: "Stage-specific scorecards and automations" },
];

/* ── Who Hatch is for — use-case cards ──────────────────────────────────────── */
const USE_CASES: { icon: string; title: L; body: L }[] = [
  {
    icon: "rocket",
    title: { tr: "Hızlı büyüyen startuplar", en: "Fast-growing startups" },
    body: {
      tr: "Tek bir işe alım uzmanı ile düzinelerce ilanı yönet. AI yığını senin yerine sıralar.",
      en: "Run dozens of roles with a single recruiter. AI sorts the stack so you don't.",
    },
  },
  {
    icon: "users",
    title: { tr: "İşe alım ekipleri", en: "Talent teams" },
    body: {
      tr: "Skorkartlar, notlar ve roller ile tüm ekip aynı adayı tek yerde değerlendirir.",
      en: "Scorecards, notes and roles let the whole team evaluate each candidate in one place.",
    },
  },
  {
    icon: "building-2",
    title: { tr: "İşe alım ajansları", en: "Recruiting agencies" },
    body: {
      tr: "Birden çok müşteri için ayrı pipeline'lar yürüt, en güçlü adayları saniyeler içinde sun.",
      en: "Run separate pipelines per client and surface your strongest candidates in seconds.",
    },
  },
  {
    icon: "globe",
    title: { tr: "Uzaktan-öncelikli şirketler", en: "Remote-first companies" },
    body: {
      tr: "Saat dilimleri ve markalı kariyer sayfasıyla dünyanın her yerinden işe al.",
      en: "Hire from anywhere with time-zone-aware scheduling and a branded careers page.",
    },
  },
];

/* ── Comparison table rows (spreadsheets+email / generic ATS / Hatch) ───────── */
type CompareValue = boolean | L | string;
const COMPARE: { feature: L; manual: CompareValue; generic: CompareValue; hatch: CompareValue }[] = [
  { feature: { tr: "AI uyum skorlaması", en: "AI match scoring" }, manual: false, generic: { tr: "Eklenti", en: "Add-on" }, hatch: true },
  { feature: { tr: "Özgeçmiş ayrıştırma", en: "Resume parsing" }, manual: { tr: "Manuel", en: "Manual" }, generic: true, hatch: true },
  { feature: { tr: "Pipeline kanban", en: "Pipeline kanban" }, manual: false, generic: true, hatch: true },
  { feature: { tr: "Mülakat planlama", en: "Interview scheduling" }, manual: { tr: "E-posta gidiş-gelişi", en: "Email back-and-forth" }, generic: { tr: "Kısmi", en: "Partial" }, hatch: true },
  { feature: { tr: "Markalı kariyer sayfası", en: "Branded careers page" }, manual: false, generic: { tr: "Ekstra ücret", en: "Extra fee" }, hatch: true },
  { feature: { tr: "İşbirliği & skorkartlar", en: "Collaboration & scorecards" }, manual: { tr: "Dağınık", en: "Scattered" }, generic: { tr: "Kısmi", en: "Partial" }, hatch: true },
  { feature: { tr: "İşe alım analitiği", en: "Hiring analytics" }, manual: false, generic: { tr: "Temel", en: "Basic" }, hatch: true },
  { feature: { tr: "Kurulum süresi", en: "Time to set up" }, manual: { tr: "Sürekli", en: "Ongoing" }, generic: { tr: "Haftalar", en: "Weeks" }, hatch: { tr: "Dakikalar", en: "Minutes" } },
];

/* ── Testimonials — SVG-initial avatars + metric chips ──────────────────────── */
const TESTIMONIALS: { quote: L; name: string; role: L; initials: string; metric: L }[] = [
  {
    quote: {
      tr: "İşe alım süremizi yarıya indirdik. AI yığını sıralıyor, biz sadece en iyi beşi konuşuyoruz.",
      en: "We cut our time-to-hire in half. AI ranks the stack and we only talk to the top five.",
    },
    name: "Maria Gomez",
    role: { tr: "İK Direktörü · Northwind", en: "Head of People · Northwind" },
    initials: "MG",
    metric: { tr: "İşe alım süresi -50%", en: "Time-to-hire -50%" },
  },
  {
    quote: {
      tr: "Bir öğleden sonra 400 başvuruyu eledik. Daha önce bir hafta sürerdi.",
      en: "We screened 400 applications in one afternoon. It used to take a week.",
    },
    name: "Liam Chen",
    role: { tr: "İşe Alım Lideri · Parable", en: "Recruiting Lead · Parable" },
    initials: "LC",
    metric: { tr: "400 aday / 1 öğleden sonra", en: "400 candidates / 1 afternoon" },
  },
  {
    quote: {
      tr: "Pipeline kanban tüm ekibi aynı sayfaya getirdi. Artık hiçbir aday gözden kaçmıyor.",
      en: "The pipeline kanban put the whole team on the same page. No candidate slips through now.",
    },
    name: "Nadia Park",
    role: { tr: "Kurucu · Formwork", en: "Founder · Formwork" },
    initials: "NP",
    metric: { tr: "0 kaçan aday", en: "0 dropped candidates" },
  },
  {
    quote: {
      tr: "Skorkartlar ve notlar sayesinde işe alım kararları artık objektif ve hızlı.",
      en: "With scorecards and notes, hiring decisions are objective and fast now.",
    },
    name: "Tom Reilly",
    role: { tr: "Müh. Müdürü · Cedarworks", en: "Eng Manager · Cedarworks" },
    initials: "TR",
    metric: { tr: "2x daha hızlı karar", en: "2x faster decisions" },
  },
  {
    quote: {
      tr: "Markalı kariyer sayfasıyla nitelikli başvuru üç katına çıktı. Hepsi tek pipeline'da.",
      en: "The branded careers page tripled our qualified applications. All in one pipeline.",
    },
    name: "Aisha Khan",
    role: { tr: "CEO · Lumen", en: "CEO · Lumen" },
    initials: "AK",
    metric: { tr: "3x nitelikli başvuru", en: "3x qualified applicants" },
  },
  {
    quote: {
      tr: "Anahtarsız demo ile beş dakikada denedik, bir günde kendi markamıza geçirdik.",
      en: "Tried the keyless demo in five minutes, branded it as ours in a day.",
    },
    name: "Diego Santos",
    role: { tr: "Operasyon · Harvest", en: "Ops · Harvest" },
    initials: "DS",
    metric: { tr: "1 günde canlı", en: "Live in a day" },
  },
];

/* ── Collaboration / scheduling / analytics highlight cards ─────────────────── */
const HIGHLIGHTS: { icon: typeof Users; title: L; body: L }[] = [
  {
    icon: Users,
    title: { tr: "Ekip işbirliği", en: "Team collaboration" },
    body: { tr: "Skorkartlar, @bahsetmeler ve roller — tek aday, tek geçmiş.", en: "Scorecards, @mentions and roles — one candidate, one history." },
  },
  {
    icon: CalendarCheck,
    title: { tr: "Mülakat planlama", en: "Interview scheduling" },
    body: { tr: "Takvimini bağla, çakışmasız davet gönder, saat dilimlerini unut.", en: "Connect your calendar, send conflict-free invites, forget time zones." },
  },
  {
    icon: ShieldCheck,
    title: { tr: "Güvenli & senin verin", en: "Secure & your data" },
    body: { tr: "Aday verisi kendi Supabase'inde, roller ve denetim kaydıyla.", en: "Candidate data in your own Supabase, governed by roles and an audit log." },
  },
];

/* ─────────────────────────────────────────────────────────────────────────────
   Interactive inline demo: a single candidate row. The visitor screens them
   (the AI match score counts up), then advances them through the pipeline one
   stage at a time. The hiring funnel on the right re-weights live as the
   candidate moves — pure useState, no deps.
   ───────────────────────────────────────────────────────────────────────────── */
const DEMO_CANDIDATE = {
  name: "Daniel Okafor",
  role: { tr: "Kıdemli Frontend Mühendisi", en: "Senior Frontend Engineer" } as L,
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
            {lang === "tr" ? "AI eleme" : "AI screening"}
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
              {lang === "tr" ? "elenmedi" : "unscored"}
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
            ? lang === "tr" ? "AI ile ele" : "Screen with AI"
            : atEnd
              ? lang === "tr" ? "İşe alındı 🎉" : "Hired 🎉"
              : lang === "tr" ? "Bir aşama ilerlet" : "Advance one stage"}
          {screened && !atEnd && <ArrowRight className="h-4 w-4" />}
          {!screened && <Sparkles className="h-4 w-4" />}
        </button>

        {/* Pipeline progress dots */}
        <div className="mt-5">
          <p className="label-mono mb-2 text-muted-foreground">{lang === "tr" ? "Pipeline ilerlemesi" : "Pipeline progress"}</p>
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
              {lang === "tr" ? "İşe alım hunisi" : "Hiring funnel"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {lang === "tr" ? "Aday ilerledikçe canlı güncellenir" : "Updates live as the candidate moves"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
            {funnelData[STAGES.length - 1].pct}%
            <span className="font-normal">{lang === "tr" ? "dönüşüm" : "convert"}</span>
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
              ? "Soldaki adayı AI ile elemeye başla — huni canlı güncellenecek."
              : "Screen the candidate on the left — the funnel will update live."
            : atEnd
              ? lang === "tr"
                ? "Daniel işe alındı. Tek pipeline, başvurudan teklife — hepsi izlenebilir."
                : "Daniel is hired. One pipeline, applied to offer — all traceable."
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
      tr: "AI eler, sen pipeline'ı ilerlet ve işe alım hunisi gözünün önünde yeniden şekillensin — sadece tıkla.",
      en: "AI screens, you advance the pipeline, and the hiring funnel reshapes before your eyes — just click.",
    } as L,
    featuresTitle: { tr: "İşe almak için ihtiyacın olan her şey", en: "Everything you need to hire" } as L,
    featuresSub: {
      tr: "Eleme'den teklife, kariyer sayfasından analitiğe — tek panel.",
      en: "From screening to offer, careers page to analytics — in one panel.",
    } as L,
    howTitle: { tr: "Dört adımda işe al", en: "Hire in four steps" } as L,
    howSub: {
      tr: "İlanı yayınla, AI elesin, mülakatı planla, işe al. İk-Mete aradaki her şeyi halleder.",
      en: "Post the role, let AI screen, schedule the interview, hire. İk-Mete handles everything in between.",
    } as L,
    screenTitle: { tr: "AI eleme, açıklanabilir şekilde", en: "AI screening, made explainable" } as L,
    screenSub: {
      tr: "Her skor bir kırılımla gelir — neden bu puan, hangi kriterler karşılandı.",
      en: "Every score comes with a breakdown — why this number, which criteria were met.",
    } as L,
    pipelineTitle: { tr: "Tüm pipeline tek bakışta", en: "Your whole pipeline at a glance" } as L,
    pipelineSub: {
      tr: "Adayları aşamalar arasında sürükle. Hiçbir başvuru gözden kaçmaz.",
      en: "Drag candidates across stages. No application ever slips.",
    } as L,
    useCasesTitle: { tr: "İk-Mete kimler için?", en: "Who İk-Mete is for" } as L,
    useCasesSub: { tr: "İşe alan her ekip için bir akış.", en: "A flow for every team that hires." } as L,
    compareTitle: { tr: "Neden ", en: "Why " } as L,
    compareSub: {
      tr: "Tablolar + e-posta ve genel ATS'lerle karşılaştır.",
      en: "Compared to spreadsheets + email and generic ATSs.",
    } as L,
    testimonialsTitle: { tr: "İşe alım ekipleri İk-Mete'yi seviyor", en: "Talent teams love İk-Mete" } as L,
    testimonialsSub: { tr: "Daha hızlı, daha iyi işe alan ekiplerden.", en: "From teams hiring faster and better." } as L,
    pricingTitle: { tr: "Basit, ekibinle büyüyen fiyatlandırma", en: "Simple pricing that grows with you" } as L,
    pricingSub: { tr: "Ücretsiz başlayın, ihtiyaç duydukça yükseltin. Sürpriz ücret yok.", en: "Start free and upgrade when you need to. No surprise fees." } as L,
    popular: { tr: "En popüler", en: "Most popular" } as L,
    faqTitle: { tr: "Sıkça sorulanlar", en: "Frequently asked" } as L,
    faqSub: { tr: "Cevabını bulamadın mı? Ekibimize yaz.", en: "Can't find an answer? Reach our team." } as L,
    ctaTitle: { tr: "Bir sonraki işe alımını bugün başlat", en: "Start your next hire today" } as L,
    ctaSub: {
      tr: "Anahtarsız demo modda aç, hazır olunca LLM'i ve Supabase'i bağla.",
      en: "Open the keyless demo, then wire your LLM and Supabase when you're ready.",
    } as L,
    trustedBy: { tr: "Modern işe alım ekipleri tarafından kullanılıyor", en: "Used by modern talent teams" } as L,
    liveFlow: { tr: "Canlı akış", en: "Live flow" } as L,
    screenEyebrow: { tr: "AI eleme", en: "AI screening" } as L,
    pipelineEyebrow: { tr: "Pipeline", en: "Pipeline" } as L,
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
                ? "Kredi kartı gerekmez · Anahtarsız demo · 5 dakikada kurulum"
                : "No credit card · Keyless demo · 5-minute setup"}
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
                <p className="text-[11px] font-semibold">{lang === "tr" ? "AI 23 adayı eledi" : "AI screened 23"}</p>
                <p className="text-[9.5px] text-muted-foreground">{lang === "tr" ? "en iyi 4 öne çıktı" : "top 4 surfaced"}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Trusted-by row */}
        <div className="border-y border-border bg-card/50">
          <div className="mx-auto max-w-6xl px-5 py-6">
            <p className="text-center text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {tt(sectionCopy.trustedBy)}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 sm:gap-x-12">
              {TRUSTED.map((c) => (
                <CompanyMark key={c} name={c} />
              ))}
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
                ? "AI sıralar ve önerir; her aşamada kararı sen verirsin. Maya'yı pipeline boyunca ilerlet."
                : "AI ranks and recommends; you decide at every stage. Advance Maya through the pipeline."}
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
            <div className="absolute -right-6 -top-6 -z-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" aria-hidden />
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
            <div key={tt(u.title)} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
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
                    {lang === "tr" ? "Tablolar + e-posta" : "Spreadsheets + email"}
                  </th>
                  <th className="px-5 py-4 text-center font-medium text-muted-foreground">
                    {lang === "tr" ? "Genel ATS" : "Generic ATS"}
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
                    <CompareCell value={row.generic} lang={lang} />
                    <CompareCell value={row.hatch} lang={lang} highlight />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── METRICS BAND ──────────────────────────────────────────────────── */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              { icon: Clock, value: "-50%", label: { tr: "ortalama işe alım süresi", en: "average time-to-hire" } as L },
              { icon: Sparkles, value: "5x", label: { tr: "daha hızlı eleme", en: "faster screening" } as L },
              { icon: Star, value: "4.9/5", label: { tr: "işe alım ekibi memnuniyeti", en: "talent team satisfaction" } as L },
            ].map((s) => {
              const I = s.icon;
              return (
                <div key={s.value} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-6 shadow-soft">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <I className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-3xl font-extrabold tracking-tight">{s.value}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{tt(s.label)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.testimonialsTitle)}</h2>
          <p className="mt-3 text-muted-foreground">{tt(sectionCopy.testimonialsSub)}</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((tm) => (
            <figure key={tm.name} className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-soft">
              <Quote className="h-5 w-5 text-primary/30" />
              <blockquote className="mt-3 flex-1 text-[14.5px] leading-relaxed text-foreground/90">
                {tt(tm.quote)}
              </blockquote>
              <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                {/* SVG-initial avatar */}
                <Avatar name={tm.name} size={40} />
                <div className="min-w-0 flex-1">
                  <figcaption className="text-sm font-semibold leading-tight">{tm.name}</figcaption>
                  <p className="truncate text-xs text-muted-foreground">{tt(tm.role)}</p>
                </div>
                <span className="rounded-full bg-success/10 px-2 py-1 text-[11px] font-semibold text-success">{tt(tm.metric)}</span>
              </div>
            </figure>
          ))}
        </div>
        <div className="mt-8 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="h-4 w-4 fill-warning text-warning" />
          ))}
          <span className="ml-2">{lang === "tr" ? "4.9/5 · 240+ ekip" : "4.9/5 · 240+ teams"}</span>
        </div>
      </section>

      {/* ── PRICING ───────────────────────────────────────────────────────── */}
      <section id="pricing" className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{tt(sectionCopy.pricingTitle)}</h2>
            <p className="mt-3 text-muted-foreground">{tt(sectionCopy.pricingSub)}</p>
          </div>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {m.pricing.map((tier) => (
              <div
                key={tier.name}
                className={cn(
                  "flex flex-col rounded-2xl border bg-card p-7 shadow-soft",
                  tier.featured ? "border-primary/40 shadow-pop ring-1 ring-primary/20" : "border-border",
                )}
              >
                {tier.featured && (
                  <span className="mb-3 inline-flex w-fit items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                    <Star className="h-3 w-3 fill-current" />
                    {tt(sectionCopy.popular)}
                  </span>
                )}
                <h3 className="font-semibold tracking-tight">{tier.name}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-extrabold tracking-tight">{typeof tier.price === "string" ? tier.price : t(tier.price)}</span>
                  {tier.period && <span className="text-sm text-muted-foreground">{t(tier.period)}</span>}
                </div>
                <p className="mt-1.5 text-sm text-muted-foreground">{t(tier.tagline)}</p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {tier.features.map((f) => (
                    <li key={t(f)} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-success/12 text-success">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                      {t(f)}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={cn(
                    "mt-7 inline-flex h-11 items-center justify-center rounded-xl text-sm font-semibold transition-all",
                    tier.featured
                      ? "bg-primary text-primary-foreground shadow-sm hover:opacity-90"
                      : "border border-border bg-card text-foreground hover:bg-muted",
                  )}
                >
                  {t(tier.cta)}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-8 text-center text-xs text-muted-foreground">
            {lang === "tr"
              ? "Fiyatlara KDV dahil değildir. Kredi kartı gerekmez, istediğiniz zaman iptal edebilirsiniz."
              : "Prices exclude VAT. No credit card required, cancel any time."}
          </p>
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
            <span>{lang === "tr" ? "AI destekli işe alım" : "AI-powered hiring"}</span>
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
