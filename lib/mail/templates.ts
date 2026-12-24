import type { Interview } from "@/lib/data/workspace";
import { MODE_LABEL, formatWhen, googleCalendarUrl, icsContent, type InviteContext } from "@/lib/interviews";

/** Candidate-facing email bodies (plain text + a simple, mail-client-safe HTML). */

export const MAIL_TZ = process.env.MAIL_TIMEZONE || "Europe/Istanbul";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isUrl = (s: string) => /^https?:\/\//i.test(s.trim());

interface Frame {
  company: string;
  preheader: string;
  heading: string;
  paragraphs: string[];
  rows?: [string, string][];
  button?: { label: string; href: string };
  secondary?: { label: string; href: string };
  closing: string[];
  footer: string;
}

function html(f: Frame) {
  const rows = (f.rows ?? [])
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px 8px 0;color:#6b7280;font-size:13px;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600">${v}</td></tr>`,
    )
    .join("");
  const btn = (b: { label: string; href: string }, primary: boolean) =>
    `<a href="${esc(b.href)}" style="display:inline-block;margin:6px 8px 6px 0;padding:11px 20px;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;${
      primary ? "background:#4f46e5;color:#ffffff" : "background:#eef2ff;color:#4338ca"
    }">${esc(b.label)}</a>`;
  return `<!doctype html><html><body style="margin:0;background:#f3f4f6;font-family:Segoe UI,Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${esc(f.preheader)}</span>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#4f46e5;padding:18px 28px;color:#ffffff;font-size:15px;font-weight:700">${esc(f.company)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 14px;font-size:20px;color:#111827">${esc(f.heading)}</h1>
${f.paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;color:#374151">${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}
${rows ? `<table cellpadding="0" cellspacing="0" style="margin:6px 0 18px;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;width:100%">${rows}</table>` : ""}
${f.button ? btn(f.button, true) : ""}${f.secondary ? btn(f.secondary, false) : ""}
<p style="margin:20px 0 0;font-size:14.5px;line-height:1.6;color:#374151">${f.closing.map(esc).join("<br>")}</p>
</td></tr>
<tr><td style="padding:14px 28px;background:#f9fafb;color:#9ca3af;font-size:11.5px;line-height:1.5">${esc(f.footer)}</td></tr>
</table></td></tr></table></body></html>`;
}

export interface BuiltMail {
  subject: string;
  text: string;
  html: string;
  ics?: { filename: string; content: string; method?: "REQUEST" | "CANCEL" };
}

/** Invite to the interview with calendar attachment and the Meet link. */
export function inviteMail(ctx: InviteContext & { extra?: string; contactEmail?: string }): BuiltMail {
  const { interview: i, candidate, company, lang } = ctx;
  const tr = lang === "tr";
  const role = ctx.job?.title ?? candidate.role;
  const when = formatWhen(i, lang, MAIL_TZ);
  const link = isUrl(i.location) ? i.location.trim() : "";
  const place = i.location && !link ? i.location : "";
  const zoned: InviteContext = { ...ctx, tz: MAIL_TZ };

  const subject = tr ? `${company} · ${role} başvurunuz için görüşme daveti` : `${company} · Interview invitation for ${role}`;
  const intro = tr
    ? `Başvurunuzu değerlendirdik ve sizi bir sonraki aşamaya almaktan memnuniyet duyuyoruz. ${role} pozisyonu için sizinle tanışmak istiyoruz.`
    : `We've reviewed your application and we'd be glad to move you to the next stage. We'd like to meet you for the ${role} role.`;
  const rows: [string, string][] = [
    [tr ? "Tarih ve saat" : "When", esc(when)],
    [tr ? "Süre" : "Duration", `${i.durationMin} ${tr ? "dakika" : "minutes"}`],
    [tr ? "Görüşme şekli" : "Format", esc(MODE_LABEL[i.mode][lang])],
  ];
  if (link) rows.push([tr ? "Google Meet" : "Google Meet", `<a href="${esc(link)}" style="color:#4f46e5">${esc(link)}</a>`]);
  if (place) rows.push([i.mode === "phone" ? (tr ? "Telefon" : "Phone") : tr ? "Adres" : "Address", esc(place)]);
  if (i.interviewer) rows.push([tr ? "Görüşmeci" : "Interviewer", esc(i.interviewer)]);

  const paragraphs = [`${tr ? "Merhaba" : "Hello"} ${candidate.name},`, intro];
  if (i.notes) paragraphs.push(i.notes);
  if (ctx.extra) paragraphs.push(ctx.extra);
  paragraphs.push(
    tr
      ? "Takvim daveti bu e-postaya ekli. Aşağıdaki düğmeyle de takviminize ekleyebilirsiniz. Bu saat size uygun değilse lütfen bu e-postayı yanıtlayın."
      : "The calendar invite is attached. You can also add it with the button below. If this time doesn't work for you, just reply to this email.",
  );
  const closing = [tr ? "Saygılarımızla," : "Best regards,", ctx.organizer.name || company, company];
  const footer = tr
    ? `Bu e-posta ${company} tarafından, başvurunuz nedeniyle gönderilmiştir.`
    : `This email was sent by ${company} because of your application.`;

  const text = [
    ...paragraphs,
    "",
    ...rows.map(([k, v]) => `${k}: ${v.replace(/<[^>]+>/g, "")}`.replace(/&amp;/g, "&")),
    "",
    ...closing,
  ].join("\n");

  return {
    subject,
    text,
    html: html({
      company,
      preheader: `${when}`,
      heading: tr ? "Görüşme davetiniz" : "Your interview invitation",
      paragraphs,
      rows,
      button: link ? { label: tr ? "Meet görüşmesine katıl" : "Join the Meet call", href: link } : undefined,
      secondary: { label: tr ? "Google Takvim'e ekle" : "Add to Google Calendar", href: googleCalendarUrl(zoned) },
      closing,
      footer,
    }),
    ics: { filename: "gorusme.ics", content: icsContent(zoned) },
  };
}

/** Cancellation of an interview the candidate was invited to; removes it from their calendar. */
export function cancelMail(ctx: InviteContext): BuiltMail {
  const { interview: i, candidate, company, lang } = ctx;
  const tr = lang === "tr";
  const when = formatWhen(i, lang, MAIL_TZ);
  const subject = tr ? `${company} · Görüşmeniz iptal edildi` : `${company} · Your interview was cancelled`;
  const paragraphs = [
    `${tr ? "Merhaba" : "Hello"} ${candidate.name},`,
    tr ? `${when} için planlanan ${candidate.role} görüşmeniz iptal edildi.` : `Your ${candidate.role} interview planned for ${when} was cancelled.`,
    tr ? "Sorularınız için bu e-postayı yanıtlayabilirsiniz." : "If you have questions, just reply to this email.",
  ];
  const closing = [tr ? "Saygılarımızla," : "Best regards,", ctx.organizer.name || company, company];
  const footer = tr ? `Bu e-posta ${company} tarafından, başvurunuz nedeniyle gönderilmiştir.` : `This email was sent by ${company} because of your application.`;
  return {
    subject,
    text: [...paragraphs, "", ...closing].join("\n"),
    html: html({ company, preheader: subject, heading: tr ? "Görüşme iptali" : "Interview cancelled", paragraphs, closing, footer }),
    ics: { filename: "iptal.ics", content: icsContent({ ...ctx, tz: MAIL_TZ }, true), method: "CANCEL" },
  };
}

/** Acceptance after the interview. Promises a conversation, not a contract: terms are for the recruiter to agree. */
export function hireMail(opts: { candidateName: string; role: string; company: string; organizer: string; lang: "tr" | "en"; extra?: string }): BuiltMail {
  const { candidateName, role, company, organizer, lang } = opts;
  const tr = lang === "tr";
  const subject = tr ? `${company} · ${role} başvurunuz olumlu sonuçlandı` : `${company} · Good news about your ${role} application`;
  const paragraphs = [
    `${tr ? "Merhaba" : "Hello"} ${candidateName},`,
    tr
      ? `Görüşmemiz için ayırdığınız zaman için teşekkür ederiz. ${role} pozisyonu için sizinle ilerlemek istediğimizi memnuniyetle bildiririz.`
      : `Thank you for the time you gave to our interview. We're glad to tell you that we'd like to move forward with you for the ${role} role.`,
  ];
  if (opts.extra) paragraphs.push(opts.extra);
  paragraphs.push(
    tr
      ? "Çalışma koşullarını ve başlangıç tarihini konuşmak için sizinle iletişime geçeceğiz. Sorularınız için bu e-postayı yanıtlayabilirsiniz."
      : "We'll be in touch to talk through the terms and a start date. If you have questions, just reply to this email.",
  );
  const closing = [tr ? "Saygılarımızla," : "Best regards,", organizer || company, company];
  const footer = tr ? `Bu e-posta ${company} tarafından, başvurunuz nedeniyle gönderilmiştir.` : `This email was sent by ${company} because of your application.`;
  return {
    subject,
    text: [...paragraphs, "", ...closing].join("\n"),
    html: html({ company, preheader: subject, heading: tr ? "Başvurunuz olumlu sonuçlandı" : "Good news about your application", paragraphs, closing, footer }),
  };
}

/** Rejection after the interview: short, respectful, no false promises. */
export function rejectMail(opts: { candidateName: string; role: string; company: string; organizer: string; lang: "tr" | "en"; extra?: string }): BuiltMail {
  const { candidateName, role, company, organizer, lang } = opts;
  const tr = lang === "tr";
  const subject = tr ? `${company} · ${role} başvurunuz hakkında` : `${company} · Your application for ${role}`;
  const paragraphs = [
    `${tr ? "Merhaba" : "Hello"} ${candidateName},`,
    tr
      ? `${role} pozisyonuna gösterdiğiniz ilgi ve görüşmemize ayırdığınız zaman için teşekkür ederiz.`
      : `Thank you for your interest in the ${role} role and for the time you gave to our interview.`,
    tr
      ? "Başvurunuzu ve görüşmemizi dikkatle değerlendirdik. Bu süreçte başka adaylarla devam etmeye karar verdik. Bu karar, sizin yetkinliklerinize dair olumsuz bir yargı anlamına gelmiyor; yalnızca bu pozisyonun mevcut ihtiyaçlarıyla eşleşmeyi esas aldık."
      : "We considered your application and our interview carefully and have decided to continue with other candidates for this position. This isn't a judgement on your abilities; we matched against the specific needs of this role.",
  ];
  if (opts.extra) paragraphs.push(opts.extra);
  paragraphs.push(
    tr ? "İleride uygun bir pozisyon açıldığında başvurunuzu görmekten memnuniyet duyarız. Kariyerinizde başarılar dileriz." : "We'd be glad to hear from you again when another suitable role opens. We wish you every success.",
  );
  const closing = [tr ? "Saygılarımızla," : "Best regards,", organizer || company, company];
  const footer = tr ? `Bu e-posta ${company} tarafından, başvurunuz nedeniyle gönderilmiştir.` : `This email was sent by ${company} because of your application.`;
  return {
    subject,
    text: [...paragraphs, "", ...closing].join("\n"),
    html: html({ company, preheader: subject, heading: tr ? "Başvurunuz hakkında" : "About your application", paragraphs, closing, footer }),
  };
}

export type { Interview };
