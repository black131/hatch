/**
 * Demo data — what makes Hatch feel alive with zero API keys. Labels are
 * bilingual ({ tr, en }); the UI resolves them to the active language. Proper
 * nouns and free text (candidate names, emails) stay as-is. Replace with real
 * queries once setup wires Supabase / the LLM / the resume parser.
 *
 * Domain: an ATS with AI resume screening. Candidates flow through a hiring
 * pipeline (Applied → Screening → Interview → Offer → Hired); the AI match
 * score ranks them.
 */
import type { L } from "@/lib/i18n/config";

/* ── Pipeline stages ───────────────────────────────────────────────────────── */
export const STAGES = ["applied", "screening", "interview", "offer", "hired"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_META: Record<Stage, { label: L; color: string }> = {
  applied: { label: { tr: "Başvuru", en: "Applied" }, color: "var(--stage-applied)" },
  screening: { label: { tr: "Eleme", en: "Screening" }, color: "var(--stage-screening)" },
  interview: { label: { tr: "Mülakat", en: "Interview" }, color: "var(--stage-interview)" },
  offer: { label: { tr: "Teklif", en: "Offer" }, color: "var(--stage-offer)" },
  hired: { label: { tr: "İşe alım", en: "Hired" }, color: "var(--stage-hired)" },
};

/* ── Candidate sources ─────────────────────────────────────────────────────── */
export const SOURCE_META: Record<string, L> = {
  careers: { tr: "Kariyer sayfası", en: "Careers page" },
  linkedin: { tr: "LinkedIn", en: "LinkedIn" },
  kariyernet: { tr: "Kariyer.net", en: "Kariyer.net" },
  referral: { tr: "Referans", en: "Referral" },
  inbound: { tr: "Doğrudan", en: "Inbound" },
  agency: { tr: "Ajans", en: "Agency" },
  other: { tr: "Diğer", en: "Other" },
};

export interface SkillScore {
  label: L;
  /** 0-100. */
  value: number;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  /** Role they applied for (matches a job title). */
  role: string;
  jobId: string;
  stage: Stage;
  /** AI match score, 0-100. */
  score: number;
  source: keyof typeof SOURCE_META;
  appliedAt: string;
  location: string;
  experience: string;
  /** One-line AI résumé summary. */
  summary: L;
  /** AI score breakdown by skill. */
  skills: SkillScore[];
  /** Recruiter notes (free text, kept as-is). */
  notes?: { who: string; at: string; text: L }[];
  /** Storage path of the uploaded CV (private bucket), if any. */
  resumePath?: string | null;
  resumeName?: string | null;
  /** Contact details from a careers-page application. */
  phone?: string;
  linkedin?: string;
  /** When the applicant accepted the privacy notice (careers-page applications). */
  consentAt?: string | null;
  /** Set when a rejection email went out. */
  rejectedAt?: string | null;
  /** Whether the score/skills came from the AI ("done") or the recruiter. */
  aiStatus?: "none" | "done" | "error";
  /** AI fit against every open role, best first. */
  aiMatches?: AiMatch[];
}

export interface AiMatch {
  job_id: string;
  score: number;
  reason: L;
}

export const candidates: Candidate[] = [
  {
    id: "cand1",
    name: "Maya Rodriguez",
    email: "maya.rodriguez@gmail.com",
    role: "Senior Frontend Engineer",
    jobId: "job1",
    stage: "interview",
    score: 94,
    source: "referral",
    appliedAt: "2026-06-09T09:12:00Z",
    location: "Austin, TX",
    experience: "8 yrs",
    summary: {
      tr: "8 yıllık deneyimli, React/TypeScript ve tasarım sistemlerinde güçlü; iki SaaS ürününü sıfırdan ölçeklendirmiş.",
      en: "8-year veteran strong in React/TypeScript and design systems; scaled two SaaS products from zero.",
    },
    skills: [
      { label: { tr: "React / TS", en: "React / TS" }, value: 96 },
      { label: { tr: "Sistem tasarımı", en: "System design" }, value: 90 },
      { label: { tr: "Liderlik", en: "Leadership" }, value: 88 },
      { label: { tr: "İletişim", en: "Communication" }, value: 95 },
    ],
    notes: [
      { who: "Alex Jordan", at: "2026-06-11T14:00:00Z", text: { tr: "Telefon eleme harikaydı, ekibe çok uygun.", en: "Phone screen was excellent, strong team fit." } },
    ],
  },
  {
    id: "cand2",
    name: "Daniel Okafor",
    email: "d.okafor@outlook.com",
    role: "Senior Frontend Engineer",
    jobId: "job1",
    stage: "screening",
    score: 88,
    source: "linkedin",
    appliedAt: "2026-06-10T11:40:00Z",
    location: "Remote · GMT+1",
    experience: "6 yrs",
    summary: {
      tr: "Performans optimizasyonu odaklı, büyük ölçekli e-ticaret frontend'leri kurmuş bir mühendis.",
      en: "Performance-focused engineer who has built large-scale e-commerce frontends.",
    },
    skills: [
      { label: { tr: "React / TS", en: "React / TS" }, value: 90 },
      { label: { tr: "Performans", en: "Performance" }, value: 92 },
      { label: { tr: "Sistem tasarımı", en: "System design" }, value: 80 },
      { label: { tr: "İletişim", en: "Communication" }, value: 84 },
    ],
  },
  {
    id: "cand3",
    name: "Priya Nair",
    email: "priya.nair@gmail.com",
    role: "Product Designer",
    jobId: "job2",
    stage: "offer",
    score: 91,
    source: "careers",
    appliedAt: "2026-06-05T16:05:00Z",
    location: "London, UK",
    experience: "7 yrs",
    summary: {
      tr: "Uçtan uca ürün tasarımcısı; B2B SaaS akışlarını ve bir tasarım sistemini tek başına yürütmüş.",
      en: "End-to-end product designer who owned B2B SaaS flows and a design system solo.",
    },
    skills: [
      { label: { tr: "UX akışları", en: "UX flows" }, value: 94 },
      { label: { tr: "Görsel tasarım", en: "Visual design" }, value: 89 },
      { label: { tr: "Araştırma", en: "Research" }, value: 86 },
      { label: { tr: "Prototipleme", en: "Prototyping" }, value: 92 },
    ],
    notes: [
      { who: "Sam Lee", at: "2026-06-12T10:30:00Z", text: { tr: "Portfolyo olağanüstü. Teklif hazırlanıyor.", en: "Portfolio is outstanding. Drafting the offer." } },
    ],
  },
  {
    id: "cand4",
    name: "Jonas Weber",
    email: "jonas.weber@proton.me",
    role: "Backend Engineer",
    jobId: "job3",
    stage: "applied",
    score: 82,
    source: "inbound",
    appliedAt: "2026-06-13T07:22:00Z",
    location: "Berlin, DE",
    experience: "5 yrs",
    summary: {
      tr: "Go ve PostgreSQL ile yüksek-trafikli API'ler kurmuş; olay-güdümlü mimaride deneyimli.",
      en: "Built high-traffic APIs in Go and PostgreSQL; experienced with event-driven architecture.",
    },
    skills: [
      { label: { tr: "Go / Node", en: "Go / Node" }, value: 88 },
      { label: { tr: "Veritabanları", en: "Databases" }, value: 85 },
      { label: { tr: "Mimari", en: "Architecture" }, value: 78 },
      { label: { tr: "İletişim", en: "Communication" }, value: 76 },
    ],
  },
  {
    id: "cand5",
    name: "Aisha Khan",
    email: "aisha.k@gmail.com",
    role: "Product Designer",
    jobId: "job2",
    stage: "screening",
    score: 79,
    source: "agency",
    appliedAt: "2026-06-11T13:10:00Z",
    location: "Toronto, CA",
    experience: "4 yrs",
    summary: {
      tr: "Mobil-öncelikli tasarımda güçlü; ajans geçmişiyle çok sayıda marka projesi teslim etmiş.",
      en: "Strong in mobile-first design; agency background with many brand projects shipped.",
    },
    skills: [
      { label: { tr: "UX akışları", en: "UX flows" }, value: 82 },
      { label: { tr: "Görsel tasarım", en: "Visual design" }, value: 88 },
      { label: { tr: "Araştırma", en: "Research" }, value: 70 },
      { label: { tr: "Prototipleme", en: "Prototyping" }, value: 80 },
    ],
  },
  {
    id: "cand6",
    name: "Tom Becker",
    email: "tom.becker@gmail.com",
    role: "Senior Frontend Engineer",
    jobId: "job1",
    stage: "applied",
    score: 71,
    source: "linkedin",
    appliedAt: "2026-06-13T08:55:00Z",
    location: "Remote · EST",
    experience: "4 yrs",
    summary: {
      tr: "Vue ve React deneyimi; startup ortamında hızlı iterasyon geçmişi var, sistem tasarımı gelişmeye açık.",
      en: "Vue and React experience; fast-iteration startup background, system design still developing.",
    },
    skills: [
      { label: { tr: "React / TS", en: "React / TS" }, value: 74 },
      { label: { tr: "Performans", en: "Performance" }, value: 68 },
      { label: { tr: "Sistem tasarımı", en: "System design" }, value: 62 },
      { label: { tr: "İletişim", en: "Communication" }, value: 80 },
    ],
  },
  {
    id: "cand7",
    name: "Lena Fischer",
    email: "lena.fischer@gmail.com",
    role: "Backend Engineer",
    jobId: "job3",
    stage: "interview",
    score: 86,
    source: "referral",
    appliedAt: "2026-06-08T10:00:00Z",
    location: "Amsterdam, NL",
    experience: "6 yrs",
    summary: {
      tr: "Dağıtık sistemler ve Kubernetes'te derin; ödeme altyapısı ölçeklendirme tecrübesi var.",
      en: "Deep in distributed systems and Kubernetes; scaled payment infrastructure.",
    },
    skills: [
      { label: { tr: "Go / Node", en: "Go / Node" }, value: 90 },
      { label: { tr: "Veritabanları", en: "Databases" }, value: 88 },
      { label: { tr: "Mimari", en: "Architecture" }, value: 84 },
      { label: { tr: "İletişim", en: "Communication" }, value: 82 },
    ],
  },
  {
    id: "cand8",
    name: "Carlos Mendes",
    email: "carlos.mendes@gmail.com",
    role: "Senior Frontend Engineer",
    jobId: "job1",
    stage: "hired",
    score: 93,
    source: "referral",
    appliedAt: "2026-05-28T09:00:00Z",
    location: "Lisbon, PT",
    experience: "9 yrs",
    summary: {
      tr: "Tasarım sistemleri ve erişilebilirlikte uzman; üç ekipte mühendislik kültürü kurmuş.",
      en: "Expert in design systems and accessibility; built engineering culture across three teams.",
    },
    skills: [
      { label: { tr: "React / TS", en: "React / TS" }, value: 95 },
      { label: { tr: "Sistem tasarımı", en: "System design" }, value: 91 },
      { label: { tr: "Liderlik", en: "Leadership" }, value: 90 },
      { label: { tr: "İletişim", en: "Communication" }, value: 92 },
    ],
  },
  {
    id: "cand9",
    name: "Nina Petrova",
    email: "nina.petrova@gmail.com",
    role: "Growth Marketer",
    jobId: "job4",
    stage: "applied",
    score: 76,
    source: "careers",
    appliedAt: "2026-06-12T18:30:00Z",
    location: "Remote · CET",
    experience: "5 yrs",
    summary: {
      tr: "Ücretli edinim ve içerik büyümesinde güçlü; bir SaaS'ın MQL'lerini iki katına çıkarmış.",
      en: "Strong in paid acquisition and content growth; doubled a SaaS's MQLs.",
    },
    skills: [
      { label: { tr: "Edinim", en: "Acquisition" }, value: 84 },
      { label: { tr: "Analitik", en: "Analytics" }, value: 80 },
      { label: { tr: "İçerik", en: "Content" }, value: 78 },
      { label: { tr: "İletişim", en: "Communication" }, value: 74 },
    ],
  },
  {
    id: "cand10",
    name: "Ravi Sharma",
    email: "ravi.sharma@gmail.com",
    role: "Backend Engineer",
    jobId: "job3",
    stage: "screening",
    score: 81,
    source: "linkedin",
    appliedAt: "2026-06-11T09:45:00Z",
    location: "Bangalore, IN",
    experience: "7 yrs",
    summary: {
      tr: "Node ve Python ile veri-yoğun servisler kurmuş; gözlemlenebilirlik ve test kültürüne önem verir.",
      en: "Built data-heavy services in Node and Python; values observability and a strong test culture.",
    },
    skills: [
      { label: { tr: "Go / Node", en: "Go / Node" }, value: 83 },
      { label: { tr: "Veritabanları", en: "Databases" }, value: 86 },
      { label: { tr: "Mimari", en: "Architecture" }, value: 79 },
      { label: { tr: "İletişim", en: "Communication" }, value: 78 },
    ],
  },
  {
    id: "cand11",
    name: "Grace Liu",
    email: "grace.liu@gmail.com",
    role: "Product Designer",
    jobId: "job2",
    stage: "interview",
    score: 84,
    source: "inbound",
    appliedAt: "2026-06-07T12:00:00Z",
    location: "Singapore, SG",
    experience: "5 yrs",
    summary: {
      tr: "Veri-bilgili tasarımcı; A/B testleriyle dönüşümü %30 artırmış akışlar tasarlamış.",
      en: "Data-informed designer; shipped flows that lifted conversion 30% via A/B testing.",
    },
    skills: [
      { label: { tr: "UX akışları", en: "UX flows" }, value: 87 },
      { label: { tr: "Görsel tasarım", en: "Visual design" }, value: 83 },
      { label: { tr: "Araştırma", en: "Research" }, value: 88 },
      { label: { tr: "Prototipleme", en: "Prototyping" }, value: 81 },
    ],
  },
  {
    id: "cand12",
    name: "Omar Haddad",
    email: "omar.haddad@gmail.com",
    role: "Growth Marketer",
    jobId: "job4",
    stage: "offer",
    score: 87,
    source: "referral",
    appliedAt: "2026-06-04T15:20:00Z",
    location: "Dubai, AE",
    experience: "6 yrs",
    summary: {
      tr: "Full-funnel growth; iki B2B markasında geliri yıllık %40 büyütmüş, deney kültürü kurmuş.",
      en: "Full-funnel growth; grew revenue 40% YoY at two B2B brands and built an experimentation culture.",
    },
    skills: [
      { label: { tr: "Edinim", en: "Acquisition" }, value: 89 },
      { label: { tr: "Analitik", en: "Analytics" }, value: 88 },
      { label: { tr: "İçerik", en: "Content" }, value: 82 },
      { label: { tr: "İletişim", en: "Communication" }, value: 90 },
    ],
  },
];

/* ── Jobs / open roles ──────────────────────────────────────────────────────── */
export interface Job {
  id: string;
  title: string;
  dept: L;
  location: L;
  type: L;
  status: "open" | "interviewing" | "paused" | "closed";
  openedAt: string;
  /** Criteria the AI matches resumes against. */
  requirements?: string;
  /** Public job ad text shown on the careers page. */
  description?: string;
}

export const jobs: Job[] = [
  { id: "job1", title: "Senior Frontend Engineer", dept: { tr: "Mühendislik", en: "Engineering" }, location: { tr: "Uzaktan · ABD", en: "Remote · US" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "interviewing", openedAt: "2026-05-22T00:00:00Z" },
  { id: "job2", title: "Product Designer", dept: { tr: "Tasarım", en: "Design" }, location: { tr: "Londra / Hibrit", en: "London / Hybrid" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "interviewing", openedAt: "2026-05-18T00:00:00Z" },
  { id: "job3", title: "Backend Engineer", dept: { tr: "Mühendislik", en: "Engineering" }, location: { tr: "Uzaktan · AB", en: "Remote · EU" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "open", openedAt: "2026-06-01T00:00:00Z" },
  { id: "job4", title: "Growth Marketer", dept: { tr: "Pazarlama", en: "Marketing" }, location: { tr: "Uzaktan", en: "Remote" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "open", openedAt: "2026-06-03T00:00:00Z" },
  { id: "job5", title: "Customer Success Lead", dept: { tr: "Müşteri", en: "Customer" }, location: { tr: "Austin, TX", en: "Austin, TX" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "paused", openedAt: "2026-04-30T00:00:00Z" },
];

/** Applicant counts per job (derived helper for the jobs list). */
export function applicantsFor(jobId: string) {
  return candidates.filter((c) => c.jobId === jobId).length;
}

/* ── Dashboard stat row ─────────────────────────────────────────────────────── */
const vsLast: L = { tr: "geçen aya göre", en: "vs last month" };

export interface DKpi {
  label: L;
  value: string;
  delta?: number;
  icon?: string;
  hint?: L;
}

export const kpis: DKpi[] = [
  { label: { tr: "Açık ilanlar", en: "Open roles" }, value: "5", delta: 2, icon: "briefcase", hint: vsLast },
  { label: { tr: "Adaylar", en: "Candidates" }, value: "248", delta: 18.4, icon: "users", hint: vsLast },
  { label: { tr: "Bu hafta mülakat", en: "Interviews this week" }, value: "12", delta: 9.0, icon: "calendar-check", hint: vsLast },
  { label: { tr: "Ort. işe alım süresi", en: "Avg time-to-hire" }, value: "14g", delta: -22.0, icon: "timer", hint: vsLast },
];

/* ── Hiring funnel (applied → hired conversion) ─────────────────────────────── */
export const funnelMeta = {
  title: { tr: "İşe alım hunisi", en: "Hiring funnel" } as L,
  subtitle: { tr: "Son 30 gün · başvurudan işe alıma", en: "Last 30 days · applied to hired" } as L,
};

export const funnel: { stage: Stage; value: number }[] = [
  { stage: "applied", value: 248 },
  { stage: "screening", value: 96 },
  { stage: "interview", value: 38 },
  { stage: "offer", value: 11 },
  { stage: "hired", value: 7 },
];

/* ── Candidates-by-source breakdown ─────────────────────────────────────────── */
export const sourceBreakdown: { source: keyof typeof SOURCE_META; value: number }[] = [
  { source: "careers", value: 92 },
  { source: "linkedin", value: 68 },
  { source: "referral", value: 44 },
  { source: "inbound", value: 28 },
  { source: "agency", value: 16 },
];

/* ── Activity feed ──────────────────────────────────────────────────────────── */
export interface DActivity {
  id: string;
  who: string;
  action: L;
  target: string;
  at: string;
  tone: "neutral" | "success" | "warning" | "info";
}

export const activity: DActivity[] = [
  { id: "a1", who: "AI Screen", action: { tr: "puanladı:", en: "scored" }, target: "Maya Rodriguez · 94", at: "2026-06-13T09:14:00Z", tone: "success" },
  { id: "a2", who: "Sam Lee", action: { tr: "teklif hazırladı:", en: "drafted offer for" }, target: "Priya Nair", at: "2026-06-13T08:40:00Z", tone: "info" },
  { id: "a3", who: "Alex Jordan", action: { tr: "mülakat planladı:", en: "scheduled interview with" }, target: "Lena Fischer", at: "2026-06-12T19:20:00Z", tone: "info" },
  { id: "a4", who: "System", action: { tr: "yeni başvuru:", en: "new application" }, target: "Jonas Weber", at: "2026-06-13T07:22:00Z", tone: "neutral" },
  { id: "a5", who: "Carlos Mendes", action: { tr: "teklifi kabul etti:", en: "accepted offer for" }, target: "Sr. Frontend", at: "2026-06-12T11:48:00Z", tone: "success" },
];

/* ── AI screening panel — top matches across all open roles ─────────────────── */
export const screeningMeta = {
  title: { tr: "AI eleme — en iyi eşleşmeler", en: "AI screening — top matches" } as L,
  subtitle: { tr: "İlana göre puanlanan en güçlü adaylar", en: "Strongest candidates scored against the role" } as L,
};

/* ── Interactive landing flow demo (a candidate hatches into a hire) ─────────── */
export const flowDemo = {
  candidate: { name: "Maya Rodriguez", role: "Senior Frontend Engineer", initials: "MR", score: 94 },
  steps: [
    { stage: "applied" as Stage, label: { tr: "Başvuru alındı", en: "Application received" } as L, sub: { tr: "Özgeçmiş kuyruğa girdi", en: "Resume queued" } as L },
    { stage: "screening" as Stage, label: { tr: "AI eleme", en: "AI screening" } as L, sub: { tr: "İlana göre puanlandı", en: "Scored against the role" } as L },
    { stage: "interview" as Stage, label: { tr: "Mülakat planlandı", en: "Interview scheduled" } as L, sub: { tr: "Takvim daveti gönderildi", en: "Calendar invite sent" } as L },
    { stage: "offer" as Stage, label: { tr: "Teklif sunuldu", en: "Offer extended" } as L, sub: { tr: "Onay bekliyor", en: "Awaiting acceptance" } as L },
    { stage: "hired" as Stage, label: { tr: "İşe alındı", en: "Hired" } as L, sub: { tr: "Pipeline tamamlandı", en: "Pipeline complete" } as L },
  ],
};
