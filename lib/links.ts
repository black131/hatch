/** "linkedin.com/in/x" → "https://linkedin.com/in/x". Empty when the text is not a web address. */
export function webUrl(text: string) {
  const t = text.trim();
  if (!t || /\s/.test(t)) return "";
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`);
    return /^https?:$/.test(u.protocol) && !u.username && /\.[^.]{2,}$/.test(u.hostname) ? u.href : "";
  } catch {
    return "";
  }
}

const MEET_CODE = /^\/([a-z]{3}-[a-z]{4}-[a-z]{3})\/?$/i;

/**
 * The meeting address inside whatever was pasted: a bare link or Meet's whole
 * "join info" text. Meet links are reduced to their code, because "?authuser=1"
 * and the like break for guests. "" = no link; null = a Meet address that is
 * not one meeting (such as /new, which opens a different meeting for everyone).
 */
export function meetingUrl(text: string): string | null {
  const found = text.match(/https?:\/\/\S+/i)?.[0] ?? text.match(/(?:[\w-]+\.)+[a-z]{2,}\/\S+/i)?.[0] ?? text;
  const url = webUrl(found.replace(/[)>\].,;]+$/, ""));
  if (!url) return "";
  const u = new URL(url);
  if (u.hostname !== "meet.google.com") return url;
  const code = u.pathname.match(MEET_CODE)?.[1];
  if (code) return `https://meet.google.com/${code.toLowerCase()}`;
  return /^\/lookup\/[\w-]+/.test(u.pathname) ? `https://meet.google.com${u.pathname}` : null;
}
