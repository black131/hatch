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
  /** A plain string, or per language ({ tr: "₺949", en: "$19" } / { tr: "Özel", en: "Custom" }). */
  price: string | L;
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
  purpose: L;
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
      { name: "Starter", price: { tr: "₺0", en: "$0" }, period: { tr: "/ay", en: "/mo" }, tagline: { tr: "İlk ilanlarınız ve küçük ekipler için.", en: "For your first roles and small teams." }, features: [{ tr: "2 açık ilan", en: "2 open roles" }, { tr: "1 kullanıcı", en: "1 user" }, { tr: "Ayda 25 CV için AI değerlendirmesi", en: "AI screening for 25 CVs a month" }, { tr: "Aday pipeline'ı ve notlar", en: "Candidate pipeline and notes" }, { tr: "Mülakat planlama ve takvim davetleri", en: "Interview scheduling and calendar invites" }], cta: { tr: "Ücretsiz başla", en: "Start free" } },
      { name: "Team", price: { tr: "₺949", en: "$19" }, period: { tr: "/ay", en: "/mo" }, tagline: { tr: "Düzenli işe alım yapan ekipler için.", en: "For teams that hire regularly." }, features: [{ tr: "Sınırsız açık ilan", en: "Unlimited open roles" }, { tr: "5 kullanıcı", en: "5 users" }, { tr: "Ayda 300 CV için AI değerlendirmesi", en: "AI screening for 300 CVs a month" }, { tr: "Toplu CV içe aktarma ve ilana göre eşleştirme", en: "Bulk CV import with role matching" }, { tr: "Starter'daki her şey", en: "Everything in Starter" }], cta: { tr: "Ücretsiz dene", en: "Try it free" }, featured: true },
      { name: "Enterprise", price: { tr: "Özel", en: "Custom" }, tagline: { tr: "Yüksek hacimli ve çok ekipli işe alım için.", en: "For high-volume, multi-team hiring." }, features: [{ tr: "Team'deki her şey", en: "Everything in Team" }, { tr: "Sınırsız kullanıcı ve CV değerlendirmesi", en: "Unlimited users and CV screening" }, { tr: "SSO ve denetim kaydı", en: "SSO and audit log" }, { tr: "Kuruma özel değerlendirme kriterleri", en: "Company-specific assessment criteria" }, { tr: "Öncelikli destek", en: "Priority support" }], cta: { tr: "Bize ulaşın", en: "Contact us" } },    ],
    faq: [
      { q: { tr: "AI uyum skoru neye göre hesaplanıyor?", en: "What is the AI match score based on?" }, a: { tr: "Her özgeçmiş, ilanda tanımladığınız gereksinimlere göre değerlendirilir: teknik yetkinlikler, deneyim düzeyi ve rol uyumu. Aday 0–100 arası bir skor ve kriter bazında bir kırılım alır; böylece bir adayın neden öne çıktığını ya da hangi noktada eksik kaldığını tek bakışta görürsünüz.", en: "Each resume is assessed against the requirements you define for the role: technical skills, seniority and role fit. Candidates receive a 0–100 score with a per-criterion breakdown, so you can see at a glance why someone stands out or where they fall short." } },
      { q: { tr: "Nihai kararı yapay zekâ mı veriyor?", en: "Does the AI make the final decision?" }, a: { tr: "Hayır. İk-Mete bir karar destek aracıdır: adayları sıralar ve gerekçesini gösterir, ancak hiçbir adayı otomatik olarak elemez. Ret, mülakat ve teklif kararları her zaman işe alım ekibinizde kalır.", en: "No. İk-Mete is a decision-support tool: it ranks candidates and explains why, but it never rejects anyone automatically. Rejection, interview and offer decisions always stay with your hiring team." } },
      { q: { tr: "Mevcut aday havuzumu taşıyabilir miyim?", en: "Can I bring over my existing talent pool?" }, a: { tr: "Evet. PDF ve DOCX özgeçmişleri toplu olarak yükleyebilir, mevcut ATS'inizden CSV ile aktarabilir ya da kariyer sayfanızdan gelen başvuruları doğrudan alabilirsiniz. Aktarılan her aday aynı kriterlerle değerlendirilir.", en: "Yes. Upload PDF and DOCX resumes in bulk, import a CSV from your current ATS, or receive applications directly from your careers page. Every imported candidate is assessed against the same criteria." } },
      { q: { tr: "Kendi işe alım sürecimize uyarlanabilir mi?", en: "Can it adapt to our own hiring process?" }, a: { tr: "Varsayılan Başvuru → Eleme → Mülakat → Teklif → İşe alım akışıyla başlayabilir, rolünüze özgü ek aşamalar tanımlayabilirsiniz. Her aşamaya kendi değerlendirme formunu ekleyerek mülakatçıların aynı ölçütlerle puanlama yapmasını sağlarsınız.", en: "Start with the default Applied → Screening → Interview → Offer → Hired flow and add stages specific to each role. Attach a scorecard to any stage so every interviewer evaluates against the same criteria." } },
      { q: { tr: "Mülakat planlaması nasıl işliyor?", en: "How does interview scheduling work?" }, a: { tr: "Google veya Outlook takviminizi bağladığınızda İk-Mete uygun zaman aralıklarınızı adaya sunar ve davetleri otomatik gönderir. Saat dilimi farkları ve çakışmalar sizin yerinize yönetilir; e-posta trafiği ortadan kalkar.", en: "Connect your Google or Outlook calendar and İk-Mete offers candidates your available slots and sends invites automatically. Time zones and conflicts are handled for you, with no back-and-forth email." } },
      { q: { tr: "Aday verileri nasıl korunuyor?", en: "How is candidate data protected?" }, a: { tr: "Aday ve ilan verileri yalnızca sizin hesabınıza özel tutulur; başka bir hesap bu kayıtlara erişemez. Yapay zekâ değerlendirmesi yalnızca ilgili ilan ve özgeçmiş üzerinden yapılır, verileriniz başka amaçlarla kullanılmaz.", en: "Candidate and role data is kept private to your account; no other account can access those records. AI assessment uses only the relevant role and resume, and your data is not used for any other purpose." } },
      { q: { tr: "Ücretsiz deneyebilir miyim?", en: "Can I try it for free?" }, a: { tr: "Evet. Starter planıyla iki açık ilan ve ayda 25 CV değerlendirmesiyle ücretsiz başlayabilirsiniz. İşe alım hacminiz arttığında aylık ₺949'luk Team planına geçebilirsiniz. Kredi kartı gerekmez.", en: "Yes. Start free on Starter with two open roles and 25 CV screenings a month, then move to Team for $19 a month as your hiring volume grows. No credit card required." } },
    ],
  },

  navGroups: [
    {
      label: { tr: "İşe alım", en: "Recruiting" },
      items: [
        { label: { tr: "Panel", en: "Dashboard" }, href: "/dashboard", icon: "layout-dashboard" },
        { label: { tr: "Adaylar", en: "Candidates" }, href: "/candidates", icon: "users" },
        { label: { tr: "İlanlar", en: "Jobs" }, href: "/jobs", icon: "briefcase" },
        { label: { tr: "Mülakatlar", en: "Interviews" }, href: "/interviews", icon: "calendar-check" },
      ],
    },
    {
      label: { tr: "Çalışma alanı", en: "Workspace" },
      items: [
        { label: { tr: "Kariyer sayfası", en: "Careers page" }, href: "/careers", icon: "globe" },
        { label: { tr: "Ekip", en: "Team" }, href: "/team", icon: "user-plus", muted: true },
        { label: { tr: "Analitik", en: "Analytics" }, href: "/analytics", icon: "chart-no-axes-column" },
        { label: { tr: "Entegrasyonlar", en: "Integrations" }, href: "/settings", icon: "plug" },
      ],
    },
  ],

  nav: [
    { label: { tr: "Panel", en: "Dashboard" }, href: "/dashboard", icon: "layout-dashboard" },
    { label: { tr: "Adaylar", en: "Candidates" }, href: "/candidates", icon: "users" },
    { label: { tr: "İlanlar", en: "Jobs" }, href: "/jobs", icon: "briefcase" },
    { label: { tr: "Mülakatlar", en: "Interviews" }, href: "/interviews", icon: "calendar-check" },
    { label: { tr: "Kariyer sayfası", en: "Careers page" }, href: "/careers", icon: "globe" },
    { label: { tr: "Analitik", en: "Analytics" }, href: "/analytics", icon: "chart-no-axes-column" },
    { label: { tr: "Ayarlar", en: "Settings" }, href: "/settings", icon: "settings" },
  ],

  integrations: [
    {
      key: "gemini",
      name: "Google Gemini",
      envVars: ["GEMINI_API_KEY"],
      required: false,
      docsUrl: "https://aistudio.google.com/apikey",
      purpose: { tr: "Her özgeçmişi ilana göre okuyup AI uyum skorunu üretir. Bağlı değilken skorlar örnek veridir.", en: "Reads each resume against the role and produces the AI match score. Without it, scores are demo data." },
    },
    {
      key: "affinda",
      name: "Affinda (resume parsing)",
      envVars: ["AFFINDA_API_KEY"],
      required: false,
      docsUrl: "https://www.affinda.com/resume-parser",
      purpose: { tr: "Ayrı bir özgeçmiş ayrıştırıcı (isteğe bağlı). CV okuma şu an Gemini ile yapılıyor; bu servise gerek yok.", en: "A separate resume parser (optional). CVs are currently read by Gemini, so this isn't needed." },
    },
    {
      key: "google_calendar",
      name: "Google Calendar",
      envVars: ["GOOGLE_CALENDAR_CLIENT_ID", "GOOGLE_CALENDAR_CLIENT_SECRET"],
      required: false,
      docsUrl: "https://console.cloud.google.com/apis/credentials",
      purpose: { tr: "Takvim API bağlantısı (isteğe bağlı). Bağlı değilken davetler Google Takvim bağlantısı, .ics dosyası veya e-posta taslağıyla iletilir.", en: "Calendar API connection (optional). Without it, invites go out via a Google Calendar link, an .ics file or an email draft." },
    },
    {
      key: "supabase",
      name: "Supabase",
      envVars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
      required: false,
      docsUrl: "https://supabase.com/dashboard/project/_/settings/api",
      purpose: { tr: "Adaylar, ilanlar ve giriş sistemi için veritabanı. Bağlı değilken uygulama demo modunda çalışır.", en: "Database and sign-in for candidates, roles and your team. Without it, the app runs in demo mode." },
    },
  ],
};

export default appConfig;
