import type { Interview } from "@/lib/data/workspace";
import type { Candidate, Job } from "@/lib/demo/data";

/**
 * Interview invitations without a mail server: a Google Calendar event
 * template with the candidate as guest (Google sends the invite when the
 * recruiter saves it), an .ics file, and a pre-filled email.
 */

export const MODE_LABEL: Record<Interview["mode"], { tr: string; en: string }> = {
  online: { tr: "Online görüşme", en: "Video call" },
  onsite: { tr: "Yüz yüze", en: "On-site" },
  phone: { tr: "Telefon", en: "Phone" },
};

interface InviteContext {
  interview: Interview;
  candidate: Candidate;
  job?: Job;
  organizer: { name: string; email: string };
  company: string;
  lang: "tr" | "en";
  /** IANA zone to print times in (server-side mail); the browser's zone when unset. */
  tz?: string;
}

const end = (i: Pick<Interview, "startsAt" | "durationMin">) => new Date(new Date(i.startsAt).getTime() + i.durationMin * 60_000);

/** 20261223T091500Z */
const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function formatWhen(i: Interview, lang: "tr" | "en", tz?: string) {
  const start = new Date(i.startsAt);
  const date = new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", {
    timeZone: tz,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(start);
  const time = (d: Date) => new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(d);
  const zone = tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return `${date}, ${time(start)}–${time(end(i))} (${zone})`;
}

function title(ctx: InviteContext) {
  const role = ctx.job?.title ?? ctx.candidate.role;
  return ctx.lang === "tr"
    ? `Mülakat: ${ctx.candidate.name} · ${role} · ${ctx.company}`
    : `Interview: ${ctx.candidate.name} · ${role} · ${ctx.company}`;
}

function details(ctx: InviteContext) {
  const { interview: i, lang } = ctx;
  const tr = lang === "tr";
  const role = ctx.job?.title ?? ctx.candidate.role;
  const lines = [
    tr ? `Merhaba ${ctx.candidate.name},` : `Hi ${ctx.candidate.name},`,
    "",
    tr
      ? `${ctx.company} bünyesindeki ${role} pozisyonu için sizinle görüşmek istiyoruz.`
      : `We'd like to meet you about the ${role} role at ${ctx.company}.`,
    "",
    `${tr ? "Tarih" : "When"}: ${formatWhen(i, lang, ctx.tz)}`,
    `${tr ? "Süre" : "Duration"}: ${i.durationMin} ${tr ? "dakika" : "minutes"}`,
    `${tr ? "Görüşme şekli" : "Format"}: ${MODE_LABEL[i.mode][lang]}`,
  ];
  if (i.location) lines.push(`${i.mode === "online" ? (tr ? "Bağlantı" : "Link") : tr ? "Adres / numara" : "Address / number"}: ${i.location}`);
  if (i.interviewer) lines.push(`${tr ? "Görüşmeci" : "Interviewer"}: ${i.interviewer}`);
  if (i.notes) lines.push("", i.notes);
  lines.push(
    "",
    tr ? "Uygun olmayan bir durum olursa lütfen bu e-postayı yanıtlayın." : "If this time doesn't work, please reply to this email.",
    "",
    tr ? "Saygılarımızla," : "Best regards,",
    ctx.organizer.name || ctx.organizer.email,
    ctx.company,
  );
  return lines.join("\n");
}

export function googleCalendarUrl(ctx: InviteContext) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title(ctx),
    dates: `${utcStamp(new Date(ctx.interview.startsAt))}/${utcStamp(end(ctx.interview))}`,
    details: details(ctx),
    location: ctx.interview.location,
  });
  if (ctx.candidate.email) params.set("add", ctx.candidate.email);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function mailtoUrl(ctx: InviteContext) {
  const params = new URLSearchParams({ subject: title(ctx), body: details(ctx) });
  // URLSearchParams encodes spaces as "+", which mail clients show literally.
  return `mailto:${encodeURIComponent(ctx.candidate.email)}?${params.toString().replace(/\+/g, "%20")}`;
}

const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Fold lines to 75 octets as RFC 5545 asks. */
function fold(line: string) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let current = "";
  for (const ch of line) {
    if (new TextEncoder().encode(current + ch).length > (out.length ? 74 : 75)) {
      out.push(current);
      current = ch;
    } else current += ch;
  }
  out.push(current);
  return out.join("\r\n ");
}

/** Whether an invitation email for this interview went to the candidate's current address. */
export const wasInvited = (candidate: Pick<Candidate, "notes" | "email">, interviewId: string) =>
  Boolean(candidate.notes?.some((n) => n.invite === interviewId && n.to === candidate.email));

/** Whether the acceptance email went to the candidate's current address. */
export const wasAccepted = (candidate: Pick<Candidate, "notes" | "email">) =>
  Boolean(candidate.notes?.some((n) => n.outcome === "hire" && n.to === candidate.email));

/** Accept and reject emails wait for this: the candidate was interviewed and has no interview still to come. */
export const interviewsDone = (interviews: Pick<Interview, "startsAt" | "durationMin">[], now: number) =>
  interviews.length > 0 && interviews.every((i) => end(i).getTime() <= now);

export function icsContent(ctx: InviteContext, cancelled = false) {
  const { interview: i } = ctx;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//İk-Mete//Interviews//TR",
    `METHOD:${cancelled ? "CANCEL" : "REQUEST"}`,
    "BEGIN:VEVENT",
    `UID:${i.id}@ikmete`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${utcStamp(new Date(i.startsAt))}`,
    `DTEND:${utcStamp(end(i))}`,
    `SUMMARY:${icsEscape(title(ctx))}`,
    ...(cancelled ? [] : [`DESCRIPTION:${icsEscape(details(ctx))}`]),
    ...(i.location ? [`LOCATION:${icsEscape(i.location)}`] : []),
    ...(ctx.organizer.email ? [`ORGANIZER;CN=${icsEscape(ctx.organizer.name || ctx.organizer.email)}:mailto:${ctx.organizer.email}`] : []),
    ...(ctx.candidate.email
      ? [`ATTENDEE;CN=${icsEscape(ctx.candidate.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${ctx.candidate.email}`]
      : []),
    `SEQUENCE:${cancelled ? 1 : 0}`,
    `STATUS:${cancelled ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function downloadIcs(ctx: InviteContext) {
  const blob = new Blob([icsContent(ctx)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mulakat-${ctx.candidate.name.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type { InviteContext };
