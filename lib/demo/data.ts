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
  notes?: { who: string; at: string; text: L; /** Interview this note records an invitation for, and the address it went to. */ invite?: string; to?: string; /** Set on the note that records the acceptance email. */ outcome?: "hire"; /** Set when a form applicant agreed to AI screening. */ aiConsent?: boolean }[];
  /** Storage path of the uploaded CV (private bucket), if any. */
  resumePath?: string | null;
  resumeName?: string | null;
  /** Contact details from a careers-page application. */
  phone?: string;
  linkedin?: string;
  /** When the applicant accepted the privacy notice (careers-page applications). */
  consentAt?: string | null;
  /** Seeded example, not a real person. */
  sample?: boolean;
  /** Set when the candidate was rejected, with or without an email. */
  rejectedAt?: string | null;
  /** Last change; the record is deleted a year after it (lib/retention.ts). */
  updatedAt?: string;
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
    name: "Elif Yıldız",
    email: "elif.yildiz@gmail.com",
    role: "Satış Uzmanı",
    jobId: "job1",
    stage: "interview",
    score: 94,
    source: "referral",
    appliedAt: "2026-06-09T09:12:00Z",
    location: "Ankara",
    experience: "8 yıl",
    summary: {
      tr: "8 yıllık B2B satış deneyimi olan aday, sanayi müşterilerine yönelik bayi ağını yönetmiş; Excel ve CRM ile haftalık raporluyor.",
      en: "Candidate with 8 years of B2B sales who managed a dealer network serving industrial customers and reports weekly with Excel and a CRM.",
    },
    skills: [
      { label: { tr: "Satış deneyimi", en: "Sales experience" }, value: 96 },
      { label: { tr: "Müşteri ilişkileri", en: "Customer relations" }, value: 90 },
      { label: { tr: "Raporlama", en: "Reporting" }, value: 88 },
      { label: { tr: "İletişim", en: "Communication" }, value: 95 },
    ],
    notes: [
      { who: "Metehan Tırpan", at: "2026-06-11T14:00:00Z", text: { tr: "Telefon eleme harikaydı, ekibe çok uygun.", en: "Phone screen was excellent, strong team fit." } },
    ],
  },
  {
    id: "cand2",
    name: "Mehmet Kaya",
    email: "mehmet.kaya@outlook.com",
    role: "Satış Uzmanı",
    jobId: "job1",
    stage: "screening",
    score: 88,
    source: "linkedin",
    appliedAt: "2026-06-10T11:40:00Z",
    location: "İstanbul",
    experience: "6 yıl",
    summary: {
      tr: "Perakende ve toptan satışta büyük hesap yönetmiş, hedef odaklı çalışan satış uzmanı.",
      en: "Sales specialist who managed key accounts in retail and wholesale and works target-driven.",
    },
    skills: [
      { label: { tr: "Satış deneyimi", en: "Sales experience" }, value: 90 },
      { label: { tr: "Müşteri ilişkileri", en: "Customer relations" }, value: 92 },
      { label: { tr: "Raporlama", en: "Reporting" }, value: 80 },
      { label: { tr: "İletişim", en: "Communication" }, value: 84 },
    ],
  },
  {
    id: "cand3",
    name: "Selin Arslan",
    email: "selin.arslan@gmail.com",
    role: "Muhasebe Uzmanı",
    jobId: "job2",
    stage: "offer",
    score: 91,
    source: "careers",
    appliedAt: "2026-06-05T16:05:00Z",
    location: "İzmir",
    experience: "7 yıl",
    summary: {
      tr: "Genel muhasebe, KDV ve mizan hazırlama deneyimi olan, e-defter ve e-fatura süreçlerine hâkim muhasebeci.",
      en: "Accountant experienced in general ledger, VAT and trial balance, comfortable with e-ledger and e-invoice.",
    },
    skills: [
      { label: { tr: "Muhasebe bilgisi", en: "Accounting knowledge" }, value: 94 },
      { label: { tr: "Mevzuat", en: "Regulations" }, value: 89 },
      { label: { tr: "Excel", en: "Excel" }, value: 86 },
      { label: { tr: "Dikkat ve düzen", en: "Accuracy" }, value: 92 },
    ],
    notes: [
      { who: "Metehan Tırpan", at: "2026-06-12T10:30:00Z", text: { tr: "Portfolyo olağanüstü. Teklif hazırlanıyor.", en: "Portfolio is outstanding. Drafting the offer." } },
    ],
  },
  {
    id: "cand4",
    name: "Ahmet Demir",
    email: "ahmet.demir@gmail.com",
    role: "Depo Sorumlusu",
    jobId: "job3",
    stage: "applied",
    score: 82,
    source: "inbound",
    appliedAt: "2026-06-13T07:22:00Z",
    location: "Bursa",
    experience: "5 yıl",
    summary: {
      tr: "Organize sanayi bölgesinde 5 yıl depo ve sevkiyat yönetmiş; forklift belgeli ve stok sayımında titiz.",
      en: "Ran warehouse and dispatch for 5 years in an industrial zone; forklift certified and thorough with stock counts.",
    },
    skills: [
      { label: { tr: "Depo yönetimi", en: "Warehouse management" }, value: 88 },
      { label: { tr: "Stok takibi", en: "Stock control" }, value: 85 },
      { label: { tr: "Ekip yönetimi", en: "Team management" }, value: 78 },
      { label: { tr: "İş sağlığı ve güvenliği", en: "Health and safety" }, value: 76 },
    ],
  },
  {
    id: "cand5",
    name: "Zeynep Şahin",
    email: "zeynep.sahin@gmail.com",
    role: "Muhasebe Uzmanı",
    jobId: "job2",
    stage: "screening",
    score: 79,
    source: "agency",
    appliedAt: "2026-06-11T13:10:00Z",
    location: "Ankara",
    experience: "4 yıl",
    summary: {
      tr: "Ön muhasebe ve cari hesap takibinde deneyimli; Excel makroları ve raporlamada güçlü.",
      en: "Experienced in bookkeeping and accounts follow-up; strong with Excel macros and reporting.",
    },
    skills: [
      { label: { tr: "Muhasebe bilgisi", en: "Accounting knowledge" }, value: 82 },
      { label: { tr: "Mevzuat", en: "Regulations" }, value: 88 },
      { label: { tr: "Excel", en: "Excel" }, value: 70 },
      { label: { tr: "Dikkat ve düzen", en: "Accuracy" }, value: 80 },
    ],
  },
  {
    id: "cand6",
    name: "Burak Öztürk",
    email: "burak.ozturk@gmail.com",
    role: "Satış Uzmanı",
    jobId: "job1",
    stage: "applied",
    score: 71,
    source: "linkedin",
    appliedAt: "2026-06-13T08:55:00Z",
    location: "Eskişehir",
    experience: "4 yıl",
    summary: {
      tr: "Saha satışında 4 yıl çalışmış, yeni bayi kazanımında başarılı, Ankara ve çevresini iyi tanıyor.",
      en: "4 years in field sales, successful at winning new dealers, knows Ankara and the surrounding region well.",
    },
    skills: [
      { label: { tr: "Satış deneyimi", en: "Sales experience" }, value: 74 },
      { label: { tr: "Müşteri ilişkileri", en: "Customer relations" }, value: 68 },
      { label: { tr: "Raporlama", en: "Reporting" }, value: 62 },
      { label: { tr: "İletişim", en: "Communication" }, value: 80 },
    ],
  },
  {
    id: "cand7",
    name: "Merve Aydın",
    email: "merve.aydin@gmail.com",
    role: "Depo Sorumlusu",
    jobId: "job3",
    stage: "interview",
    score: 86,
    source: "referral",
    appliedAt: "2026-06-08T10:00:00Z",
    location: "Kocaeli",
    experience: "6 yıl",
    summary: {
      tr: "Lojistik ve depo operasyonlarında barkodlu stok sistemleriyle çalışmış, ekip koordinasyonunda güçlü.",
      en: "Worked with barcode stock systems in logistics and warehouse operations; strong at coordinating teams.",
    },
    skills: [
      { label: { tr: "Depo yönetimi", en: "Warehouse management" }, value: 90 },
      { label: { tr: "Stok takibi", en: "Stock control" }, value: 88 },
      { label: { tr: "Ekip yönetimi", en: "Team management" }, value: 84 },
      { label: { tr: "İş sağlığı ve güvenliği", en: "Health and safety" }, value: 82 },
    ],
  },
  {
    id: "cand8",
    name: "Can Yılmaz",
    email: "can.yilmaz@gmail.com",
    role: "Satış Uzmanı",
    jobId: "job1",
    stage: "hired",
    score: 93,
    source: "referral",
    appliedAt: "2026-05-28T09:00:00Z",
    location: "Konya",
    experience: "9 yıl",
    summary: {
      tr: "9 yıllık satış ve bölge müdürlüğü deneyimi; ekip kurmuş ve ciro hedeflerini üst üste aşmış.",
      en: "9 years in sales and regional management; built teams and beat revenue targets repeatedly.",
    },
    skills: [
      { label: { tr: "Satış deneyimi", en: "Sales experience" }, value: 95 },
      { label: { tr: "Müşteri ilişkileri", en: "Customer relations" }, value: 91 },
      { label: { tr: "Raporlama", en: "Reporting" }, value: 90 },
      { label: { tr: "İletişim", en: "Communication" }, value: 92 },
    ],
  },
  {
    id: "cand9",
    name: "Deniz Koç",
    email: "deniz.koc@gmail.com",
    role: "Pazarlama Uzmanı",
    jobId: "job4",
    stage: "applied",
    score: 76,
    source: "careers",
    appliedAt: "2026-06-12T18:30:00Z",
    location: "Antalya",
    experience: "5 yıl",
    summary: {
      tr: "Sosyal medya ve içerik yönetiminde 5 yıl; reklam bütçesi yönetmiş, kampanya sonuçlarını raporluyor.",
      en: "5 years in social media and content; managed ad budgets and reports on campaign results.",
    },
    skills: [
      { label: { tr: "Dijital pazarlama", en: "Digital marketing" }, value: 84 },
      { label: { tr: "İçerik üretimi", en: "Content" }, value: 80 },
      { label: { tr: "Analiz", en: "Analytics" }, value: 78 },
      { label: { tr: "Yaratıcılık", en: "Creativity" }, value: 74 },
    ],
  },
  {
    id: "cand10",
    name: "Ayşe Çelik",
    email: "ayse.celik@gmail.com",
    role: "Depo Sorumlusu",
    jobId: "job3",
    stage: "screening",
    score: 81,
    source: "linkedin",
    appliedAt: "2026-06-11T09:45:00Z",
    location: "Gaziantep",
    experience: "7 yıl",
    summary: {
      tr: "Depo ve sevkiyat planlamada 7 yıl; ERP kullanımı ve iş sağlığı ve güvenliği eğitimleri tamam.",
      en: "7 years in warehouse and dispatch planning; ERP user with completed health and safety training.",
    },
    skills: [
      { label: { tr: "Depo yönetimi", en: "Warehouse management" }, value: 83 },
      { label: { tr: "Stok takibi", en: "Stock control" }, value: 86 },
      { label: { tr: "Ekip yönetimi", en: "Team management" }, value: 79 },
      { label: { tr: "İş sağlığı ve güvenliği", en: "Health and safety" }, value: 78 },
    ],
  },
  {
    id: "cand11",
    name: "Hülya Polat",
    email: "hulya.polat@gmail.com",
    role: "Muhasebe Uzmanı",
    jobId: "job2",
    stage: "interview",
    score: 84,
    source: "inbound",
    appliedAt: "2026-06-07T12:00:00Z",
    location: "Ankara",
    experience: "5 yıl",
    summary: {
      tr: "Mali müşavirlik bürosunda 5 yıl; beyanname, SGK bildirgeleri ve defter tutma işlerinde deneyimli.",
      en: "5 years at a tax advisory office; experienced in filings, social-security returns and bookkeeping.",
    },
    skills: [
      { label: { tr: "Muhasebe bilgisi", en: "Accounting knowledge" }, value: 87 },
      { label: { tr: "Mevzuat", en: "Regulations" }, value: 83 },
      { label: { tr: "Excel", en: "Excel" }, value: 88 },
      { label: { tr: "Dikkat ve düzen", en: "Accuracy" }, value: 81 },
    ],
  },
  {
    id: "cand12",
    name: "Emre Güneş",
    email: "emre.gunes@gmail.com",
    role: "Pazarlama Uzmanı",
    jobId: "job4",
    stage: "offer",
    score: 87,
    source: "referral",
    appliedAt: "2026-06-04T15:20:00Z",
    location: "İstanbul",
    experience: "6 yıl",
    summary: {
      tr: "E-ticaret pazarlamasında 6 yıl; arama motoru ve sosyal medya reklamlarında dönüşüm artırmış.",
      en: "6 years in e-commerce marketing; raised conversions in search and social ads.",
    },
    skills: [
      { label: { tr: "Dijital pazarlama", en: "Digital marketing" }, value: 89 },
      { label: { tr: "İçerik üretimi", en: "Content" }, value: 88 },
      { label: { tr: "Analiz", en: "Analytics" }, value: 82 },
      { label: { tr: "Yaratıcılık", en: "Creativity" }, value: 90 },
    ],
  },
];

/* ── Jobs / open roles ──────────────────────────────────────────────────────── */
export interface Job {
  /** Seeded example: never published on the careers page. */
  sample?: boolean;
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
  { id: "job1", title: "Satış Uzmanı", dept: { tr: "Satış", en: "Sales" }, location: { tr: "Ankara · Ofis", en: "Ankara · Office" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "interviewing", openedAt: "2026-05-22T00:00:00Z" },
  { id: "job2", title: "Muhasebe Uzmanı", dept: { tr: "Finans", en: "Finance" }, location: { tr: "Ankara / Hibrit", en: "Ankara / Hybrid" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "interviewing", openedAt: "2026-05-18T00:00:00Z" },
  { id: "job3", title: "Depo Sorumlusu", dept: { tr: "Operasyon", en: "Operations" }, location: { tr: "Ankara · OSB", en: "Ankara · OSB" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "open", openedAt: "2026-06-01T00:00:00Z" },
  { id: "job4", title: "Pazarlama Uzmanı", dept: { tr: "Pazarlama", en: "Marketing" }, location: { tr: "Uzaktan", en: "Remote" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "open", openedAt: "2026-06-03T00:00:00Z" },
  { id: "job5", title: "Müşteri Temsilcisi", dept: { tr: "Müşteri", en: "Customer" }, location: { tr: "Ankara", en: "Ankara" }, type: { tr: "Tam zamanlı", en: "Full-time" }, status: "paused", openedAt: "2026-04-30T00:00:00Z" },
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
  subtitle: { tr: "Tüm zamanlar · başvurudan işe alıma", en: "All time · applied to hired" } as L,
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
  { id: "a1", who: "Yapay zekâ", action: { tr: "puanladı:", en: "scored" }, target: "Elif Yıldız · 94", at: "2026-06-13T09:14:00Z", tone: "success" },
  { id: "a2", who: "Metehan Tırpan", action: { tr: "teklif hazırladı:", en: "drafted offer for" }, target: "Selin Arslan", at: "2026-06-13T08:40:00Z", tone: "info" },
  { id: "a3", who: "Metehan Tırpan", action: { tr: "mülakat planladı:", en: "scheduled interview with" }, target: "Merve Aydın", at: "2026-06-12T19:20:00Z", tone: "info" },
  { id: "a4", who: "Sistem", action: { tr: "yeni başvuru:", en: "new application" }, target: "Ahmet Demir", at: "2026-06-13T07:22:00Z", tone: "neutral" },
  { id: "a5", who: "Burak Öztürk", action: { tr: "teklifi kabul etti:", en: "accepted offer for" }, target: "Satış Uzmanı", at: "2026-06-12T11:48:00Z", tone: "success" },
];

/* ── AI screening panel — top matches across all open roles ─────────────────── */
export const screeningMeta = {
  title: { tr: "Yapay zekâ puanı: en uygun adaylar", en: "AI screening — top matches" } as L,
  subtitle: { tr: "İlana göre puanlanan en güçlü adaylar", en: "Strongest candidates scored against the role" } as L,
};

/* ── Interactive landing flow demo (a candidate hatches into a hire) ─────────── */
export const flowDemo = {
  candidate: { name: "Elif Yıldız", role: "Satış Uzmanı", initials: "EY", score: 91 },
  steps: [
    { stage: "applied" as Stage, label: { tr: "Başvuru alındı", en: "Application received" } as L, sub: { tr: "Özgeçmiş alındı", en: "Resume queued" } as L },
    { stage: "screening" as Stage, label: { tr: "Yapay zekâ puanı", en: "AI screening" } as L, sub: { tr: "İlana göre puanlandı", en: "Scored against the role" } as L },
    { stage: "interview" as Stage, label: { tr: "Mülakat planlandı", en: "Interview scheduled" } as L, sub: { tr: "Takvim daveti gönderildi", en: "Calendar invite sent" } as L },
    { stage: "offer" as Stage, label: { tr: "Teklif sunuldu", en: "Offer extended" } as L, sub: { tr: "Onay bekliyor", en: "Awaiting acceptance" } as L },
    { stage: "hired" as Stage, label: { tr: "İşe alındı", en: "Hired" } as L, sub: { tr: "Süreç tamamlandı", en: "Pipeline complete" } as L },
  ],
};
