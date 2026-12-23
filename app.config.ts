/**
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │  app.config.ts — the single source of truth for this starter.            │
 * │                                                                          │
 * │  Every user-facing string is bilingual: { tr: "...", en: "..." }.        │
 * │  The guided setup (run `/setup`, or say "bu projeyi kur") edits this      │
 * │  file plus app/globals.css and .env.local.                               │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 *  HATCH — an applicant tracking system (ATS) with AI resume screening & match
 *  scoring. Move candidates through a hiring pipeline; let AI rank the inbox so
 *  you decide. Modeled on real recruiting products (Manatal, hireEZ). English
 *  brand; copy toggles TR/EN.
 */
import type { L } from "@/lib/i18n/config";

export type IconName = string;

export interface NavItem {
  label: L;
  href: string;
  icon: IconName;
  /** Optional "Soon" / "Beta" style badge shown muted in the sidebar. */
  badge?: L;
  /** Render as disabled/muted (e.g. a not-yet-shipped section). */
  muted?: boolean;
}

export interface NavGroup {
  label: L;
  items: NavItem[];
}

export interface Feature {
  icon: IconName;
  title: L;
  body: L;
}

export interface Stat {
  value: string;
  label: L;
}

export interface PricingTier {
  name: string;
  price: string;
  period?: L;
  tagline: L;
  features: L[];
  cta: L;
  featured?: boolean;
}

export interface FaqItem {
  q: L;
  a: L;
}

export interface Integration {
  key: string;
  name: string;
  envVars: string[];
  required: boolean;
  docsUrl: string;
  purpose: string;
}

export interface AppConfig {
  name: string;
  tagline: L;
  description: L;
  domain: string;
  logoText: string;
  accentName: string;
  marketing: {
    badge: L;
    heroTitle: L;
    heroAccent: L;
    heroSubtitle: L;
    heroCtaPrimary: L;
    heroCtaSecondary: L;
    features: Feature[];
    stats: Stat[];
    pricing: PricingTier[];
    faq: FaqItem[];
  };
  /** Sidebar navigation, grouped (Recruiting / Workspace). */
  navGroups: NavGroup[];
  /** Flat nav (kept for the topbar title lookup + back-compat). */
  nav: NavItem[];
  integrations: Integration[];
}

export const appConfig: AppConfig = {
  name: "İk-Mete",
  tagline: {
    tr: "Daha iyi işe al, daha hızlı — AI eler, sen karar verirsin.",
    en: "Hire better, faster — AI screens, you decide.",
  },
  description: {
    tr: "AI özgeçmiş eleme ve uyum skorlamasıyla bir aday takip sistemi (ATS). Adayları başvurudan işe alıma kadar tek bir pipeline'da yönet; AI gelen kutusunu sıralasın, kararı sen ver.",
    en: "An applicant tracking system (ATS) with AI resume screening and match scoring. Manage candidates from applied to hired in one pipeline; let AI rank the inbox while you make the call.",
  },
  domain: "ik-mete.com",
  logoText: "İ",
  accentName: "indigo",

  marketing: {
    badge: { tr: "AI destekli işe alım", en: "AI-powered hiring" },
    heroTitle: {
      tr: "Daha iyi işe al, daha hızlı —",
      en: "Hire better, faster —",
    },
    heroAccent: {
      tr: "AI eler, sen karar verirsin.",
      en: "AI screens, you decide.",
    },
    heroSubtitle: {
      tr: "İk-Mete her özgeçmişi iş ilanına göre okur, bir uyum skoru verir ve en güçlü adayları öne çıkarır. Sen pipeline'ı sürükle, mülakatı planla ve doğru kişiyi günler değil saatler içinde işe al.",
      en: "İk-Mete reads every resume against the role, scores the fit, and surfaces your strongest candidates. You drag the pipeline, schedule the interview, and hire the right person in hours, not days.",
    },
    heroCtaPrimary: { tr: "Ücretsiz başla", en: "Start free" },
    heroCtaSecondary: { tr: "Canlı demoyu gör", en: "See the live demo" },
    features: [
      { icon: "sparkles", title: { tr: "AI özgeçmiş eleme", en: "AI resume screening" }, body: { tr: "Her özgeçmiş iş ilanına göre okunur ve 0-100 uyum skoruyla, beceri kırılımıyla puanlanır. Yığını saniyeler içinde sıralarsın.", en: "Every resume is read against the role and scored 0-100 with a skill breakdown. You rank the stack in seconds." } },
      { icon: "kanban", title: { tr: "Pipeline kanban", en: "Pipeline kanban" }, body: { tr: "Adayları Başvuru → Eleme → Mülakat → Teklif → İşe alım arasında sürükle. Her sütun, her aşama tek bakışta.", en: "Drag candidates across Applied → Screening → Interview → Offer → Hired. Every column, every stage, at a glance." } },
      { icon: "calendar-check", title: { tr: "Mülakat planlama", en: "Interview scheduling" }, body: { tr: "Takvimini bağla, uygun saatleri paylaş, adaya tek tıkla davet gönder. Çift rezervasyon yok.", en: "Connect your calendar, share open slots, and invite candidates in one click. No double-booking." } },
      { icon: "globe", title: { tr: "Kariyer sayfası", en: "Careers page" }, body: { tr: "Markalı, barındırılan bir kariyer sayfası açılan ilanlarını otomatik yayınlar. Başvurular doğrudan pipeline'a düşer.", en: "A branded, hosted careers page auto-publishes your open roles. Applications land straight in the pipeline." } },
      { icon: "users", title: { tr: "Ekip işbirliği", en: "Team collaboration" }, body: { tr: "Skorkartlar, notlar, @bahsetmeler ve roller. Tüm işe alım ekibi aynı adayı tek yerde değerlendirir.", en: "Scorecards, notes, @mentions and roles. Your whole hiring team evaluates each candidate in one place." } },
      { icon: "chart-no-axes-column", title: { tr: "İşe alım analitiği", en: "Hiring analytics" }, body: { tr: "Dönüşüm hunisi, işe alım süresi ve kaynak başına kalite. Hangi kanalın en iyi adayları getirdiğini gör.", en: "Funnel conversion, time-to-hire, and quality per source. See which channel brings your best candidates." } },
    ],
    stats: [
      { value: "-50%", label: { tr: "işe alım süresi", en: "time-to-hire" } },
      { value: "5x", label: { tr: "daha hızlı eleme", en: "faster screening" } },
      { value: "94%", label: { tr: "skor isabeti", en: "score accuracy" } },
      { value: "1", label: { tr: "tek pipeline", en: "single pipeline" } },
    ],
    pricing: [
      { name: "Starter", price: "$0", period: { tr: "/ay", en: "/mo" }, tagline: { tr: "İlk işe alımın için.", en: "For your first hire." }, features: [{ tr: "2 açık ilana kadar", en: "Up to 2 open roles" }, { tr: "1 koltuk", en: "1 seat" }, { tr: "AI eleme (50 aday/ay)", en: "AI screening (50 candidates/mo)" }, { tr: "Pipeline kanban", en: "Pipeline kanban" }], cta: { tr: "Başla", en: "Get started" } },
      { name: "Growth", price: "$79", period: { tr: "/ay", en: "/mo" }, tagline: { tr: "Büyüyen ekipler için.", en: "For growing teams." }, features: [{ tr: "Sınırsız açık ilan", en: "Unlimited open roles" }, { tr: "10 koltuk", en: "10 seats" }, { tr: "Sınırsız AI eleme", en: "Unlimited AI screening" }, { tr: "Mülakat planlama + kariyer sayfası", en: "Interview scheduling + careers page" }, { tr: "Analitik & skorkartlar", en: "Analytics & scorecards" }], cta: { tr: "Ücretsiz dene", en: "Start free trial" }, featured: true },
      { name: "Enterprise", price: "Custom", tagline: { tr: "Kurumsal işe alım için.", en: "For enterprise hiring." }, features: [{ tr: "Growth'taki her şey", en: "Everything in Growth" }, { tr: "Sınırsız koltuk & roller", en: "Unlimited seats & roles" }, { tr: "SSO & denetim kaydı", en: "SSO & audit log" }, { tr: "Özel skorlama modeli", en: "Custom scoring model" }, { tr: "Özel hesap yöneticisi", en: "Dedicated manager" }], cta: { tr: "Satışa ulaş", en: "Contact sales" } },
    ],
    faq: [
      { q: { tr: "AI uyum skoru nasıl çalışıyor?", en: "How does the AI match score work?" }, a: { tr: "İk-Mete her özgeçmişi iş ilanının gereksinimlerine göre okur, beceri, deneyim ve uyum bazında 0-100 arası puanlar ve hangi kriterleri karşıladığını gösteren bir kırılım sunar. Karar her zaman sende kalır.", en: "İk-Mete reads each resume against the role's requirements, scores it 0-100 across skills, experience and fit, and shows a breakdown of which criteria it met. The decision always stays with you." } },
      { q: { tr: "Adayların özgeçmişlerini içe aktarabilir miyim?", en: "Can I import existing candidates?" }, a: { tr: "Evet. PDF/DOCX özgeçmişleri sürükle, mevcut ATS'inden CSV içe aktar ya da kariyer sayfasından gelen başvuruları doğrudan al. Hepsi otomatik ayrıştırılıp skorlanır.", en: "Yes. Drag in PDF/DOCX resumes, import a CSV from your current ATS, or take applications straight from the careers page. All are parsed and scored automatically." } },
      { q: { tr: "Pipeline aşamalarını özelleştirebilir miyim?", en: "Can I customize the pipeline stages?" }, a: { tr: "Varsayılan Başvuru → Eleme → Mülakat → Teklif → İşe alım akışını kullanabilir ya da kendi aşamalarını ekleyebilirsin. Her aşama için skorkart ve otomasyon tanımlanır.", en: "Use the default Applied → Screening → Interview → Offer → Hired flow, or add your own stages. Each stage can carry its own scorecard and automation." } },
      { q: { tr: "Mülakat planlama için neye ihtiyacım var?", en: "What do I need for interview scheduling?" }, a: { tr: "Google veya Outlook takvimini bağla; İk-Mete uygun saatleri adaya gösterir ve davetleri otomatik gönderir. Saat dilimleri ve çakışmalar otomatik yönetilir.", en: "Connect your Google or Outlook calendar; İk-Mete shows candidates your open slots and sends invites automatically. Time zones and conflicts are handled for you." } },
      { q: { tr: "Denemek için anahtar gerekli mi?", en: "Do I need keys to try it?" }, a: { tr: "Hayır. Gerçekçi örnek adaylar ve ilanlarla demo modda açılır — hemen tıklayabilirsin.", en: "No. It boots in demo mode with realistic sample candidates and roles — click around immediately." } },
      { q: { tr: "Verilerim güvende mi?", en: "Is my candidate data safe?" }, a: { tr: "Aday verisi kendi Supabase örneğinde tutulur; roller ve denetim kaydıyla erişim kontrol edilir. AI eleme yalnızca senin ilan ve özgeçmiş bağlamını kullanır.", en: "Candidate data lives in your own Supabase instance, with access governed by roles and an audit log. AI screening only uses your role and resume context." } },
      { q: { tr: "Teknoloji nedir?", en: "What's the stack?" }, a: { tr: "Next.js 16, React 19, Tailwind v4. AI eleme için bir LLM, özgeçmiş ayrıştırma için bir parser ve auth/DB için Supabase'e bağlanır.", en: "Next.js 16, React 19, Tailwind v4. Wires to an LLM for screening, a resume parser, and Supabase for auth/DB." } },
      { q: { tr: "Yayına alabilir miyim?", en: "Can I deploy it?" }, a: { tr: "Evet — standart bir Next.js uygulaması. Vercel'e veya herhangi bir Node sunucusuna gönder.", en: "Yes — it's a standard Next.js app. Push to Vercel or any Node host." } },
    ],
  },

  navGroups: [
    {
      label: { tr: "İşe alım", en: "Recruiting" },
      items: [
        { label: { tr: "Panel", en: "Dashboard" }, href: "/dashboard", icon: "layout-dashboard" },
        { label: { tr: "Adaylar", en: "Candidates" }, href: "/candidates", icon: "users" },
        { label: { tr: "İlanlar", en: "Jobs" }, href: "/jobs", icon: "briefcase" },
        { label: { tr: "Mülakatlar", en: "Interviews" }, href: "/interviews", icon: "calendar-check", badge: { tr: "Yakında", en: "Soon" }, muted: true },
      ],
    },
    {
      label: { tr: "Çalışma alanı", en: "Workspace" },
      items: [
        { label: { tr: "Kariyer sayfası", en: "Careers page" }, href: "/careers", icon: "globe", muted: true },
        { label: { tr: "Ekip", en: "Team" }, href: "/team", icon: "user-plus", muted: true },
        { label: { tr: "Analitik", en: "Analytics" }, href: "/analytics", icon: "chart-no-axes-column", muted: true },
        { label: { tr: "Entegrasyonlar", en: "Integrations" }, href: "/settings", icon: "plug" },
      ],
    },
  ],

  nav: [
    { label: { tr: "Panel", en: "Dashboard" }, href: "/dashboard", icon: "layout-dashboard" },
    { label: { tr: "Adaylar", en: "Candidates" }, href: "/candidates", icon: "users" },
    { label: { tr: "İlanlar", en: "Jobs" }, href: "/jobs", icon: "briefcase" },
    { label: { tr: "Ayarlar", en: "Settings" }, href: "/settings", icon: "settings" },
  ],

  integrations: [
    {
      key: "anthropic",
      name: "Anthropic (Claude)",
      envVars: ["ANTHROPIC_API_KEY"],
      required: false,
      docsUrl: "https://console.anthropic.com/settings/keys",
      purpose: "LLM that reads each resume against the role and produces the AI match score. Without it, scores are demo data.",
    },
    {
      key: "affinda",
      name: "Affinda (resume parsing)",
      envVars: ["AFFINDA_API_KEY"],
      required: false,
      docsUrl: "https://www.affinda.com/resume-parser",
      purpose: "Parses uploaded PDF/DOCX resumes into structured candidate fields. Without it, candidates come from demo data.",
    },
    {
      key: "google_calendar",
      name: "Google Calendar",
      envVars: ["GOOGLE_CALENDAR_CLIENT_ID", "GOOGLE_CALENDAR_CLIENT_SECRET"],
      required: false,
      docsUrl: "https://console.cloud.google.com/apis/credentials",
      purpose: "Schedules interviews and sends invites from your calendar. Without it, scheduling is a demo flow.",
    },
    {
      key: "supabase",
      name: "Supabase",
      envVars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
      required: false,
      docsUrl: "https://supabase.com/dashboard/project/_/settings/api",
      purpose: "Database & auth for candidates, jobs and your team. Without it, the app runs in demo mode.",
    },
  ],
};

export default appConfig;
