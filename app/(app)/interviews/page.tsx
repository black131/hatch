"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarCheck, MapPin, Trash2, User, Video, Phone, Building2 } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { WorkspaceNotice } from "@/components/app/workspace-notice";
import { InviteActions, OutcomePanel } from "@/components/app/workspace-dialogs";
import { useLang } from "@/components/i18n/language-provider";
import { useWorkspace, type Interview } from "@/lib/data/workspace";
import { formatWhen, interviewsDone, MODE_LABEL, wasAccepted, wasInvited } from "@/lib/interviews";
import { useNow } from "@/lib/use-now";
import type { Candidate } from "@/lib/demo/data";

const MODE_ICON = { online: Video, onsite: Building2, phone: Phone } as const;

export default function InterviewsPage() {
  const { lang } = useLang();
  const { interviews, candidates, loading, error, deleteInterview, emailCandidate } = useWorkspace();
  const now = useNow();
  const [deciding, setDeciding] = useState<{ interviewId: string; kind: "hire" | "reject" } | null>(null);
  const tr = lang === "tr";

  const upcoming = interviews.filter((i) => new Date(i.startsAt).getTime() >= now);
  const past = interviews.filter((i) => new Date(i.startsAt).getTime() < now).reverse();

  async function remove(i: Interview, candidate: Candidate) {
    const { name } = candidate;
    const notify = wasInvited(candidate, i.id) && new Date(i.startsAt).getTime() > now;
    const question = tr ? `${name} ile mülakat iptal edilsin mi?` : `Cancel the interview with ${name}?`;
    const notice = tr ? " Adaya iptal e-postası gönderilecek." : " A cancellation email will be sent to them.";
    if (!window.confirm(notify ? question + notice : question)) return;
    if (notify) {
      try {
        await emailCandidate(candidate.id, { kind: "cancel", interviewId: i.id });
      } catch (err) {
        const reason = (err as { message?: string })?.message ?? "";
        if (!window.confirm(tr ? `İptal e-postası gönderilemedi. ${reason} Mülakat adaya haber verilmeden silinsin mi?` : `The cancellation email wasn't sent. ${reason} Delete the interview without telling them?`)) return;
      }
    }
    try {
      await deleteInterview(i.id);
    } catch (err) {
      window.alert((err as { message?: string })?.message ?? (tr ? "Silinemedi." : "Couldn't delete."));
    }
  }

  /** After the interview: the result, or the two emails that announce it. */
  function outcome(i: Interview, candidate: Candidate) {
    if (new Date(i.startsAt).getTime() >= now) return null;
    if (candidate.rejectedAt) return <p className="text-[12.5px] font-medium text-destructive">{tr ? "Reddedildi" : "Rejected"}</p>;
    if (wasAccepted(candidate)) return <p className="text-[12.5px] font-medium text-success">{tr ? "Kabul e-postası gönderildi" : "Acceptance email sent"}</p>;
    if (deciding?.interviewId === i.id) return <OutcomePanel key={deciding.kind} kind={deciding.kind} candidate={candidate} onDone={() => setDeciding(null)} />;
    if (!interviewsDone(interviews.filter((x) => x.candidateId === candidate.id), now))
      return <p className="text-[12.5px] text-muted-foreground">{tr ? "Kabul ve ret e-postası adayın mülakatları bitince açılır." : "Accept and reject emails open once the candidate's interviews are over."}</p>;
    const button = "cursor-pointer rounded-md border border-border px-2.5 py-1 text-[12px] font-semibold transition-colors hover:bg-muted";
    return (
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setDeciding({ interviewId: i.id, kind: "hire" })} className={`${button} text-success`}>
          {tr ? "Adayı kabul et" : "Accept"}
        </button>
        <button type="button" onClick={() => setDeciding({ interviewId: i.id, kind: "reject" })} className={`${button} text-destructive`}>
          {tr ? "Adayı reddet" : "Reject"}
        </button>
      </div>
    );
  }

  // Called as a function, not rendered as <Row>: a component defined here would remount, and lose typed text, on every refresh.
  function row(i: Interview) {
    const candidate = candidates.find((c) => c.id === i.candidateId);
    if (!candidate) return null;
    const Icon = MODE_ICON[i.mode];
    return (
      <div key={i.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft sm:flex-row sm:items-start">
        <Avatar name={candidate.name} size={40} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <p className="font-semibold">{candidate.name}</p>
            <p className="text-[13px] text-muted-foreground">{candidate.role}</p>
          </div>
          <p className="inline-flex items-center gap-1.5 text-[13px] font-medium">
            <CalendarCheck className="h-4 w-4 text-primary" />
            {formatWhen(i, lang)}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Icon className="h-3.5 w-3.5" />
              {MODE_LABEL[i.mode][lang]}
            </span>
            {i.location && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {/^https?:\/\//i.test(i.location) ? (
                  <a href={i.location} target="_blank" rel="noopener noreferrer" className="truncate font-medium text-primary hover:underline">
                    {i.location.replace(/^https?:\/\//i, "")}
                  </a>
                ) : (
                  <span className="truncate">{i.location}</span>
                )}
              </span>
            )}
            {i.interviewer && (
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                {i.interviewer}
              </span>
            )}
          </div>
          <InviteActions interview={i} candidate={candidate} compact />
          {outcome(i, candidate)}
        </div>
        <button
          onClick={() => remove(i, candidate)}
          aria-label={tr ? "Mülakatı iptal et" : "Cancel interview"}
          title={tr ? "Mülakatı iptal et" : "Cancel interview"}
          className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center self-end rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive sm:self-start"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] animate-fade-in space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">{tr ? "Mülakatlar" : "Interviews"}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {tr ? "Planlanan görüşmeler ve aday davetleri." : "Scheduled interviews and candidate invites."}
        </p>
      </div>

      <WorkspaceNotice loading={loading} error={error} />

      {!loading && interviews.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <CalendarCheck className="mx-auto h-8 w-8 text-primary" />
          <p className="mt-3 font-medium">{tr ? "Henüz planlanmış mülakat yok" : "No interviews scheduled yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {tr ? "Bir adayın detayını açıp “Mülakat planla”ya basın." : "Open a candidate and press “Schedule”."}{" "}
            <Link href="/candidates" className="font-medium text-primary hover:underline">
              {tr ? "Adaylara git" : "Go to candidates"}
            </Link>
          </p>
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="space-y-3">
          <h2 className="label-mono text-muted-foreground">
            {tr ? "Yaklaşan" : "Upcoming"} · {upcoming.length}
          </h2>
          {upcoming.map(row)}
        </section>
      )}

      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="label-mono text-muted-foreground">
            {tr ? "Geçmiş" : "Past"} · {past.length}
          </h2>
          {past.map(row)}
        </section>
      )}
    </div>
  );
}
