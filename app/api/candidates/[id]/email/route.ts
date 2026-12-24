import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import appConfig from "@/app.config";
import { createClient } from "@/lib/supabase/server";
import { splitAbout } from "@/lib/contact-line";
import { mailsSentToday, takeDaily } from "@/lib/usage";
import { interviewsDone, wasAccepted, wasInvited } from "@/lib/interviews";
import { isMailConfigured, mailSender, sendMail } from "@/lib/mail/send";
import { cancelMail, hireMail, inviteMail, rejectMail, type BuiltMail } from "@/lib/mail/templates";
import type { Interview } from "@/lib/data/workspace";
import type { Candidate } from "@/lib/demo/data";

/**
 * Email the candidate and record it on them so the team can see it: an interview
 * invite (calendar + Meet link) or its cancellation before the interview, and
 * the outcome (hire or reject) only once the interview is over.
 */

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("invite"), interviewId: z.string().uuid(), lang: z.enum(["tr", "en"]), extra: z.string().max(1000).optional() }),
  z.object({ kind: z.literal("cancel"), interviewId: z.string().uuid(), lang: z.enum(["tr", "en"]) }),
  z.object({ kind: z.enum(["hire", "reject"]), lang: z.enum(["tr", "en"]), extra: z.string().max(1000).optional() }),
]);

const fail = (error: string, status: number, detail?: string) => NextResponse.json({ error, detail }, { status });
/** Emails all accounts together may send per day: signing up again doesn't buy more. */
const MAIL_TOTAL_LIMIT = Number(process.env.MAIL_TOTAL_LIMIT) || 100;
/** Emails one account may send per day, so a sign-up can't use this mailbox to spam. */
const MAIL_DAILY_LIMIT = Number(process.env.MAIL_DAILY_LIMIT) || 30;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isMailConfigured()) return fail("mail_not_configured", 503);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("unauthorized", 401);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("bad_request", 400);
  const body = parsed.data;
  const { id } = await params;

  const { data: row, error } = await supabase.from("candidates").select("*").eq("id", id).single();
  if (error || !row) return fail("not_found", 404);
  if (!EMAIL.test(row.email ?? "")) return fail("no_email", 409);
  // One rejection per candidate: a double click or a retry must not mail them twice.
  if (body.kind === "reject" && row.rejected_at) return fail("already_rejected", 409);
  if ((body.kind === "invite" || body.kind === "hire") && row.rejected_at) return fail("candidate_rejected", 409);
  if (body.kind === "hire" && wasAccepted({ notes: row.notes ?? [], email: row.email })) return fail("already_accepted", 409);
  if (body.kind === "hire" || body.kind === "reject") {
    const { data: held, error: heldError } = await supabase.from("interviews").select("starts_at,duration_min").eq("candidate_id", id);
    if (heldError) return fail("db_error", 500, heldError.message);
    if (!interviewsDone(held.map((i) => ({ startsAt: i.starts_at, durationMin: i.duration_min })), Date.now())) return fail("interview_pending", 409);
  }

  const { data: profile } = await supabase.from("company_profiles").select("name,about").maybeSingle();
  const company = profile?.name || appConfig.name;
  const contact = splitAbout(profile?.about ?? "").email;
  const organizerName = (user.user_metadata?.full_name as string | undefined) || user.email || company;

  let mail: BuiltMail;
  let note: string;
  const candidate = { id: row.id, name: row.name, email: row.email, role: row.role } as Candidate;

  if (body.kind === "invite" || body.kind === "cancel") {
    const { data: iv } = await supabase.from("interviews").select("*").eq("id", body.interviewId).eq("candidate_id", id).single();
    if (!iv) return fail("interview_not_found", 404);
    const interview: Interview = {
      id: iv.id,
      candidateId: iv.candidate_id,
      jobId: iv.job_id,
      startsAt: iv.starts_at,
      durationMin: iv.duration_min,
      mode: iv.mode,
      location: iv.location,
      interviewer: iv.interviewer,
      notes: iv.notes,
    };
    const invited = wasInvited({ notes: row.notes ?? [], email: row.email }, iv.id);
    if (body.kind === "invite" && invited) return fail("already_invited", 409);
    if (body.kind === "invite" && new Date(iv.starts_at).getTime() < Date.now()) return fail("interview_past", 409);
    if (body.kind === "cancel" && !invited) return fail("not_invited", 409);
    const context = { interview, candidate, organizer: { name: organizerName, email: mailSender() }, company, lang: body.lang };
    mail = body.kind === "invite" ? inviteMail({ ...context, extra: body.extra }) : cancelMail(context);
    if (body.kind === "cancel") note = body.lang === "tr" ? "Mülakat iptal e-postası gönderildi." : "Interview cancellation email sent.";
    else note = body.lang === "tr" ? "Mülakat daveti gönderildi: takvim dosyası ve toplantı bağlantısıyla." : "Interview invite sent with the calendar file and meeting link.";
  } else {
    const build = body.kind === "hire" ? hireMail : rejectMail;
    mail = build({ candidateName: row.name, role: row.role, company, organizer: organizerName, lang: body.lang, extra: body.extra });
    if (body.kind === "hire") note = body.lang === "tr" ? "Kabul e-postası gönderildi." : "Acceptance email sent.";
    else note = body.lang === "tr" ? "Ret e-postası gönderildi." : "Rejection email sent.";
  }

  const allowed = await mailsSentToday().then((sent) => sent < MAIL_TOTAL_LIMIT && takeDaily(user.id, "mail", MAIL_DAILY_LIMIT)).catch((e) => {
    console.error("[email] could not record usage:", e instanceof Error ? e.message : e);
    return null;
  });
  if (allowed === null) return fail("server_error", 500);
  if (!allowed) return fail("mail_daily_limit", 429);

  try {
    await sendMail({ to: row.email, replyTo: contact || user.email || undefined, fromName: company, ...mail });
  } catch (e) {
    return fail("mail_failed", 502, e instanceof Error ? e.message : String(e));
  }

  const stageOrder = ["applied", "screening", "interview", "offer", "hired"];
  const patch: Record<string, unknown> = {
    notes: [...(row.notes ?? []), { who: organizerName, at: new Date().toISOString(), text: { tr: note, en: note }, ...(body.kind === "invite" ? { invite: body.interviewId, to: row.email } : {}), ...(body.kind === "hire" ? { outcome: "hire", to: row.email } : {}) }],
  };
  const stage = body.kind === "invite" ? "interview" : body.kind === "hire" ? "offer" : null;
  if (stage && stageOrder.indexOf(row.stage) < stageOrder.indexOf(stage)) patch.stage = stage;
  const { data: updated, error: updateError } = await supabase.from("candidates").update(patch).eq("id", id).select().single();
  if (updateError) return fail("db_error", 500, updateError.message);

  // rejected_at comes from migration 004; a database without it still gets the mail + note.
  if (body.kind === "reject") {
    const { data: withFlag } = await supabase.from("candidates").update({ rejected_at: new Date().toISOString() }).eq("id", id).select().single();
    if (withFlag) return NextResponse.json({ candidate: withFlag });
  }
  return NextResponse.json({ candidate: updated });
}
