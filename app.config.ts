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
    tr: "Daha hızlı işe al, yapay zekâ puanlar, sen karar verirsin.",
    en: "Hire better, faster — AI screens, you decide.",
  },
  description: {
    tr: "Yapay zekâ destekli aday takip sistemi. Özgeçmişleri ilana göre puanlar, adayları başvurudan işe alıma tek panoda toplar, kabul ve ret e-postasını tek tıkla gönderir. Kararı sen verirsin.",
    en: "An applicant tracking system (ATS) with AI resume screening and match scoring. Manage candidates from applied to hired in one pipeline; let AI rank the inbox while you make the call.",
  },
  domain: "ikmete.vercel.app",
  logoText: "İ",
  accentName: "indigo",

  marketing: {
    badge: { tr: "Yapay zekâ destekli işe alım", en: "AI-powered hiring" },
    heroTitle: {
      tr: "Daha hızlı işe al,",
      en: "Hire better, faster —",
    },
    heroAccent: {
      tr: "yapay zekâ puanlar, sen karar verirsin.",
      en: "AI screens, you decide.",
    },
    heroSubtitle: {
      tr: "İk-Mete her özgeçmişi iş ilanına göre okur, uyum puanı verir ve en uygun adayları öne çıkarır. Sen adayı panoda ilerlet, mülakatı planla, kabul ya da ret e-postasını tek tıkla gönder.",
      en: "İk-Mete reads every resume against the role, scores the fit, and surfaces your strongest candidates. You move candidates through the pipeline, schedule the interview, and hire the right person in hours, not days.",
    },
    heroCtaPrimary: { tr: "Ücretsiz başla", en: "Start free" },
    heroCtaSecondary: { tr: "Giriş yap", en: "Sign in" },
    features: [
      { icon: "sparkles", title: { tr: "Yapay zekâ özgeçmiş puanı", en: "AI resume scoring" }, body: { tr: "Her özgeçmiş ilana göre okunur ve 0-100 arası puanlanır. Puanın nedeni yazılı gelir, kararı sen verirsin.", en: "Every resume is read against the role and scored 0-100. The reason comes in writing; you make the call." } },
      { icon: "kanban", title: { tr: "Aday panosu", en: "Candidate board" }, body: { tr: "Adayları Başvuru, Eleme, Mülakat, Teklif ve İşe alım sütunları arasında ilerlet. Her aşama tek bakışta.", en: "Move candidates across Applied, Screening, Interview, Offer and Hired. Every stage at a glance." } },
      { icon: "mail", title: { tr: "Kabul ve ret e-postası", en: "Accept and reject emails" }, body: { tr: "Mülakattan sonra sonucu adaya nazik bir e-postayla tek tıkla bildir.", en: "After the interview, tell the candidate the result in one click with a courteous email." } },
      { icon: "calendar-check", title: { tr: "Mülakat planlama", en: "Interview scheduling" }, body: { tr: "Tarih, süre ve görüşmeciyi gir, Meet bağlantısını ekle. Davet Türkiye saatiyle ve takvim dosyasıyla gider.", en: "Enter the date, length and interviewer and add the Meet link. The invite goes out in local time with a calendar file." } },
      { icon: "globe", title: { tr: "Kariyer sayfası", en: "Careers page" }, body: { tr: "Şirketine ait bir kariyer sayfası açık ilanlarını yayınlar. Başvurular CV'siyle birlikte panona düşer.", en: "A careers page for your company publishes your open roles. Applications land on your board with the CV." } },
      { icon: "chart-no-axes-column", title: { tr: "İşe alım analitiği", en: "Hiring analytics" }, body: { tr: "Aşamalar arası dönüşüm ve kaynak başına kalite. Hangi kanalın iyi adaylar getirdiğini gör.", en: "Conversion between stages and quality per source. See which channel brings good candidates." } },
    ],
    stats: [
      { value: "0-100", label: { tr: "uyum puanı", en: "fit score" } },
      { value: "5", label: { tr: "işe alım aşaması", en: "hiring stages" } },
      { value: "1", label: { tr: "tek panoda", en: "single board" } },
    ],
    pricing: [],
    faq: [
      { q: { tr: "Yapay zekâ puanı neye göre hesaplanıyor?", en: "What is the AI score based on?" }, a: { tr: "Her özgeçmiş, ilanda yazdığın gereksinimlere göre değerlendirilir: beceriler, deneyim ve role uyum. Aday 0-100 arası bir puan ve becerilere göre bir dökümle gelir; böylece bir adayın neden öne çıktığını ya da neyin eksik kaldığını görürsün.", en: "Each resume is assessed against the requirements you wrote for the role: skills, experience and role fit. Candidates get a 0-100 score and a breakdown, so you can see why someone stands out or what is missing." } },
      { q: { tr: "Nihai kararı yapay zekâ mı veriyor?", en: "Does the AI make the final decision?" }, a: { tr: "Hayır. İk-Mete bir karar destek aracıdır: adayları sıralar ve nedenini gösterir ama kimseyi kendiliğinden elemez. Ret, mülakat ve kabul e-postası ancak sen düğmeye bastığında gider.", en: "No. İk-Mete is a decision-support tool: it ranks candidates and explains why but never rejects anyone on its own. Accept, reject and interview emails go out only when you press the button." } },
      { q: { tr: "Eldeki CV'leri aktarabilir miyim?", en: "Can I bring my existing CVs?" }, a: { tr: "Evet. PDF ve DOCX özgeçmişleri tek tek ya da birlikte yükleyebilirsin, ayrıca kariyer sayfandan gelen başvurular doğrudan panona düşer. Yüklediğin her CV aynı ölçütlerle puanlanır; kariyer sayfasından gelen CV'ler adayın onayı olmadan yapay zekâya gönderilmez.", en: "Yes. Upload PDF and DOCX resumes one by one or together, and applications from your careers page land on your board. Every CV you upload is scored against the same criteria; careers-page CVs are not sent to the AI without the applicant's consent." } },
      { q: { tr: "Mülakat daveti nasıl gidiyor?", en: "How does the interview invite work?" }, a: { tr: "Tarih, süre ve görüşmeciyi girer, Google Meet bağlantını eklersin. Daveti gönderdiğinde aday, bağlantıyı ve takvim dosyasını alır; takvimine tek tıkla ekler. Takvim hesabını bağlamak şimdilik yok.", en: "Enter the date, length and interviewer and add your Google Meet link. When you send the invite, the candidate gets the link and a calendar file and adds it in one click. Connecting a calendar account is not available yet." } },
      { q: { tr: "Ekip arkadaşlarımla birlikte kullanabilir miyim?", en: "Can I use it with my teammates?" }, a: { tr: "Şimdilik her hesap yalnızca kendi verisini görür. Ortak çalışma alanı planımızda; test sürecinde buna gerçekten ihtiyaç olup olmadığını sizden öğrenmek istiyoruz.", en: "For now each account sees only its own data. A shared workspace is planned, and we want to learn from the test phase whether you really need it." } },
      { q: { tr: "Aday verileri nasıl korunuyor?", en: "How is candidate data protected?" }, a: { tr: "Aday ve ilan verileri yalnızca senin hesabına özeldir; başka bir hesap bu kayıtları göremez. Bir CV'yi puanlattığında dosya, ilan şartlarıyla birlikte Google Gemini'ye gönderilir. Kayıtlar yurt dışındaki sunucularda durur ve 1 yıl işlem görmeyen adaylar otomatik silinir. Ayrıntılar KVKK Aydınlatma Metni'nde.", en: "Candidate and role data is private to your account; no other account can see it. When you score a CV, the file is sent to Google Gemini with the role criteria. Records are kept on servers outside Türkiye, and candidates untouched for a year are deleted automatically. See the privacy notice for details." } },
      { q: { tr: "Ücretli mi?", en: "Does it cost anything?" }, a: { tr: "Test sürecinde ücretsiz. Şimdilik ödeme sistemi yok ve kredi kartı istenmez. Ücretli planlar yayına geçmeden önce duyurulur.", en: "It is free during the test phase. There is no payment system yet and no card is asked for. Paid plans are announced before launch." } },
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
      purpose: { tr: "Her özgeçmişi ilana göre okuyup yapay zekâ uyum puanını üretir. Bağlı değilken puanlar örnek veridir.", en: "Reads each resume against the role and produces the AI match score. Without it, scores are demo data." },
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
