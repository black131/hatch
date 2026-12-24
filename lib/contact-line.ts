/** The KVKK contact address is kept as an "İletişim: …" line inside the company's about text. */
const CONTACT_LINE = /^[^\S\n]*(?:İletişim|Iletisim|Contact)[^\S\n]*:[^\S\n]*(\S+@\S+)[^\S\n]*$/im;

export function splitAbout(about: string) {
  const m = about.match(CONTACT_LINE);
  return { text: about.replace(CONTACT_LINE, "").trim(), email: m?.[1] ?? "" };
}

export const joinAbout = (text: string, email: string) => [text.trim(), email.trim() && `İletişim: ${email.trim()}`].filter(Boolean).join("\n\n");
