/**
 * Facts the legal pages are built from. Keep them true: if a provider, region or
 * retention period changes in the app, change it here in the same commit.
 */
export const LEGAL = {
  /** Stored with each new account, so it is known which text the person saw. */
  version: "2026-12-24",
  updated: "24 Aralık 2026",
  /** As published on aktifankaraosgb.com (contact and company pages). */
  controller: {
    name: "Aktif Ankara OSGB Ltd. Şti.",
    address: "Eryaman Mahallesi 312. Sokak No: 7/B Etimesgut / Ankara",
    email: "info@aktifankaraosgb.com",
  },
};

/** A candidate untouched for this long is deleted with their CV (lib/retention.ts). Hired people are kept. */
export const RETENTION_DAYS = 365;
/** Access log entries (ids only) are kept this long. */
export const LOG_RETENTION_DAYS = 730;

export const LEGAL_LINKS = [
  { href: "/kvkk", tr: "KVKK Aydınlatma Metni", en: "KVKK Notice" },
  { href: "/gizlilik", tr: "Gizlilik Politikası", en: "Privacy Policy" },
  { href: "/cerez", tr: "Çerez Politikası", en: "Cookie Policy" },
  { href: "/kosullar", tr: "Kullanım Koşulları", en: "Terms of Use" },
];
