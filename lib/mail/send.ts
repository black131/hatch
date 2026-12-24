import nodemailer from "nodemailer";

/**
 * Transactional mail over plain SMTP (Gmail app password, Brevo, Resend SMTP…).
 * Server-only. Without SMTP_* the app still runs; the UI explains what's missing.
 */

export const isMailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

export const mailSender = () => process.env.SMTP_USER ?? "";

export interface OutgoingMail {
  to: string;
  replyTo?: string;
  fromName: string;
  subject: string;
  text: string;
  html: string;
  /** A calendar invite attached so Gmail/Outlook show "Add to calendar". */
  ics?: { filename: string; content: string; method?: "REQUEST" | "CANCEL" };
}

export async function sendMail(m: OutgoingMail) {
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const from = process.env.MAIL_FROM || process.env.SMTP_USER!;
  await transport.sendMail({
    from: { name: m.fromName, address: from },
    to: m.to,
    replyTo: m.replyTo,
    subject: m.subject,
    text: m.text,
    html: m.html,
    ...(m.ics
      ? {
          icalEvent: { method: m.ics.method ?? "REQUEST", filename: m.ics.filename, content: m.ics.content },
        }
      : {}),
  });
}
