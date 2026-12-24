"use client";

import { useRef, useState } from "react";
import { X, CalendarPlus, Mail, MapPin, Briefcase, Check, Trash2, Loader2, FileText, Download, Upload, Sparkles, ArrowRightLeft, Phone, Link2, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { ScoreRing, SkillBar, isUnscored } from "@/components/app/score";
import { useLang } from "@/components/i18n/language-provider";
import { cn, formatDate } from "@/lib/utils";
import { useWorkspace } from "@/lib/data/workspace";
import { formatWhen, wasAccepted } from "@/lib/interviews";
import { RETENTION_DAYS } from "@/lib/legal";
import { InviteActions, OutcomePanel } from "@/components/app/workspace-dialogs";
import { STAGE_META, SOURCE_META, STAGES, type Candidate, type Stage } from "@/lib/demo/data";

/**
 * Right-hand candidate detail drawer: AI résumé summary, score breakdown by
 * skill, CV upload/download and AI re-screening (with a better-role
 * suggestion), interviews with invite links, the stage stepper, notes and
 * delete. The parent owns selection + stage state; the rest goes through the
 * workspace.
 */
export function CandidateDrawer({
  candidate,
  onClose,
  onAdvance,
  spotlight = false,
}: {
  candidate: Candidate;
  onClose: () => void;
  onAdvance: (id: string, stage: Stage) => void;
  /** Shown by default rather than picked by the user: hidden where the drawer is an overlay. */
  spotlight?: boolean;
}) {
  const { t, lang } = useLang();
  const { addNote, deleteCandidate, setRejected, uploadResume, downloadResume, screenCandidate, moveToJob, openDialog, interviews, jobs, aiConfigured, live } = useWorkspace();
  const fileInput = useRef<HTMLInputElement>(null);
  const candidateInterviews = interviews.filter((i) => i.candidateId === candidate.id);
  const bestMatch = candidate.aiMatches?.[0];
  const currentMatch = candidate.aiMatches?.find((m) => m.job_id === candidate.jobId);
  const betterJob =
    bestMatch && bestMatch.job_id !== candidate.jobId && bestMatch.score >= (currentMatch?.score ?? 0) + 10
      ? jobs.find((j) => j.id === bestMatch.job_id && j.status !== "closed")
      : undefined;
  const stageIdx = STAGES.indexOf(candidate.stage);
  const tr = lang === "tr";
  const [deciding, setDeciding] = useState<"hire" | "reject" | null>(null);
  const accepted = wasAccepted(candidate);
  // Same rule as aiBlockedFor() on the server: form applicants decide whether AI may read their CV.
  const aiBlocked = Boolean(candidate.consentAt) && !candidate.notes?.some((n) => n.aiConsent);
  const deletesOn = candidate.updatedAt && candidate.stage !== "hired" ? new Date(new Date(candidate.updatedAt).getTime() + RETENTION_DAYS * 86_400_000).toISOString() : null;
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"note" | "delete" | "upload" | "download" | "screen" | "move" | "reject" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function saveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy("note");
    setActionError(null);
    try {
      await addNote(candidate.id, note);
      setNote("");
    } catch (err) {
      setActionError((err as { message?: string })?.message ?? (tr ? "Not kaydedilemedi." : "Couldn't save the note."));
    } finally {
      setBusy(null);
    }
  }

  /** Run an async action with a busy flag and the shared error line. */
  async function act(kind: NonNullable<typeof busy>, fn: () => Promise<unknown>, fallback: string) {
    setBusy(kind);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError((err as { message?: string })?.message || fallback);
    } finally {
      setBusy(null);
    }
  }

  async function onPickResume(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await act("upload", async () => {
      await uploadResume(candidate.id, file);
      if (aiConfigured && !aiBlocked) {
        setBusy("screen");
        await screenCandidate(candidate.id);
      }
    }, tr ? "CV yüklenemedi." : "Couldn't upload the CV.");
  }

  async function remove() {
    if (!window.confirm(tr ? `${candidate.name} silinsin mi? Bu işlem geri alınamaz.` : `Delete ${candidate.name}? This can't be undone.`)) return;
    setBusy("delete");
    setActionError(null);
    try {
      await deleteCandidate(candidate.id);
      onClose();
    } catch (err) {
      setActionError((err as { message?: string })?.message ?? (tr ? "Aday silinemedi." : "Couldn't delete the candidate."));
      setBusy(null);
    }
  }

  return (
    // Beside the list on wide screens; a full-height overlay below xl, under the z-50 dialogs.
    <aside
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        "animate-float-up max-xl:fixed max-xl:inset-0 max-xl:mb-0 max-xl:z-40 max-xl:overflow-y-auto max-xl:overscroll-contain max-xl:bg-black/40 max-xl:p-3 xl:sticky xl:top-2 xl:self-start",
        spotlight && "max-xl:hidden",
      )}
    >
      <div className="max-xl:ml-auto max-xl:max-w-md space-y-5 rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-semibold tracking-tight">
            {lang === "tr" ? "Aday detayı" : "Candidate details"}
          </h2>
          <button
            onClick={onClose}
            aria-label={lang === "tr" ? "Kapat" : "Close"}
            className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Header: avatar + score ring */}
        <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
          <Avatar name={candidate.name} size={48} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold leading-tight">{candidate.name}</p>
            <p className="truncate text-xs text-muted-foreground">{candidate.role}</p>
          </div>
          <ScoreRing score={candidate.score} size={64} pending={isUnscored(candidate)} />
        </div>

        {/* Meta chips */}
        <div className="grid grid-cols-2 gap-2 text-[12.5px]">
          {candidate.location && <span className="inline-flex items-center gap-1.5 text-muted-foreground"><MapPin className="h-3.5 w-3.5" /> {candidate.location}</span>}
          {candidate.experience && <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Briefcase className="h-3.5 w-3.5" /> {candidate.experience}</span>}
          <span className="inline-flex items-center gap-1.5 truncate text-muted-foreground"><Mail className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{candidate.email}</span></span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">{t(SOURCE_META[candidate.source] ?? SOURCE_META.other)}</span>
          {candidate.phone && (
            <a href={`tel:${candidate.phone}`} className="inline-flex items-center gap-1.5 truncate text-muted-foreground hover:text-foreground">
              <Phone className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{candidate.phone}</span>
            </a>
          )}
          {candidate.linkedin && /^https?:\/\//.test(candidate.linkedin) && (
            <a href={candidate.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 truncate text-primary hover:underline">
              <Link2 className="h-3.5 w-3.5 shrink-0" /> LinkedIn
            </a>
          )}
          {candidate.consentAt && (
            <span className="col-span-2 inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-success" />
              {tr ? "Aydınlatma metnini okudu" : "Read the privacy notice"} · {formatDate(candidate.consentAt, { day: "2-digit", month: "short", year: "numeric" }, lang)}
            </span>
          )}
        </div>

        {/* AI résumé summary */}
        <div>
          <p className="label-mono text-muted-foreground">{candidate.aiStatus === "done" ? (tr ? "AI özgeçmiş özeti" : "AI resume summary") : tr ? "Özet" : "Summary"}</p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-foreground/90">
            {t(candidate.summary) || <span className="text-muted-foreground">{tr ? "Özet girilmemiş." : "No summary yet."}</span>}
          </p>
        </div>

        {/* AI score breakdown by skill */}
        <div>
          <p className="label-mono text-muted-foreground">{candidate.aiStatus === "done" ? (tr ? "AI skor kırılımı" : "AI score breakdown") : tr ? "Skor kırılımı" : "Score breakdown"}</p>
          {candidate.skills.length > 0 ? (
            <div className="mt-3 space-y-3">
              {candidate.skills.map((s) => (
                <SkillBar key={t(s.label)} label={t(s.label)} value={s.value} />
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-[12.5px] text-muted-foreground">
              {candidate.aiStatus === "error"
                ? tr ? "AI değerlendirmesi tamamlanamadı. CV varsa aşağıdan yeniden deneyebilirsiniz." : "The AI assessment didn't finish. If there is a CV, you can retry below."
                : isUnscored(candidate)
                  ? tr ? "Bu aday henüz puanlanmadı." : "This candidate hasn't been scored yet."
                  : tr ? "Bu aday için AI değerlendirmesi henüz yapılmadı. Gösterilen skor sizin ön değerlendirmeniz." : "No AI assessment yet for this candidate. The score shown is your own initial assessment."}
            </p>
          )}
        </div>

        {/* CV + AI */}
        {live && (
          <div>
            <p className="label-mono text-muted-foreground">CV</p>
            <input ref={fileInput} type="file" accept=".pdf,.docx" hidden onChange={onPickResume} />
            {candidate.resumePath ? (
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-border bg-muted/30 p-2.5">
                <FileText className="h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{candidate.resumeName || "CV"}</span>
                <button
                  onClick={() => act("download", () => downloadResume(candidate), tr ? "CV indirilemedi." : "Couldn't download the CV.")}
                  disabled={busy !== null}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  {busy === "download" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  {tr ? "İndir" : "Download"}
                </button>
                <button
                  onClick={() => fileInput.current?.click()}
                  disabled={busy !== null}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-muted-foreground hover:bg-muted disabled:opacity-50"
                >
                  {tr ? "Değiştir" : "Replace"}
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileInput.current?.click()}
                disabled={busy !== null}
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2.5 text-[12.5px] font-medium text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-50"
              >
                {busy === "upload" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {tr ? "CV yükle (PDF / DOCX)" : "Upload CV (PDF / DOCX)"}
              </button>
            )}
            {candidate.resumePath && aiConfigured && aiBlocked && (
              <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                {tr ? "Bu aday kariyer sayfasından başvurdu, CV'sinin yapay zekâya gönderilmesi için onayı yok. CV'yi indirip kendiniz inceleyin." : "This person applied through the careers page and there is no consent for AI screening. Download the CV and review it yourself."}
              </p>
            )}
            {candidate.resumePath && aiConfigured && !aiBlocked && (
              <button
                onClick={() => act("screen", () => screenCandidate(candidate.id), tr ? "AI değerlendirmesi başarısız." : "AI screening failed.")}
                disabled={busy !== null}
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary/10 py-2 text-[12.5px] font-semibold text-primary hover:bg-primary/15 disabled:opacity-50"
              >
                {busy === "screen" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {busy === "screen"
                  ? tr ? "AI CV'yi okuyor…" : "AI is reading the CV…"
                  : candidate.aiStatus === "done"
                    ? tr ? "AI ile yeniden değerlendir" : "Re-screen with AI"
                    : tr ? "AI ile değerlendir" : "Screen with AI"}
              </button>
            )}
            {candidate.aiMatches && candidate.aiMatches.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">{tr ? "İlanlara göre AI uyumu" : "AI fit by role"}</p>
                {candidate.aiMatches.slice(0, 3).map((m) => {
                  const job = jobs.find((j) => j.id === m.job_id);
                  if (!job) return null;
                  return (
                    <div key={m.job_id} className={cn("rounded-lg border px-2.5 py-2", m.job_id === candidate.jobId ? "border-primary/40 bg-primary/[0.04]" : "border-border")}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-semibold">{job.title}</span>
                        <span className="tnum text-[12px] font-bold">{m.score}</span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">{t(m.reason)}</p>
                    </div>
                  );
                })}
                {betterJob && (
                  <button
                    onClick={() => act("move", () => moveToJob(candidate.id, betterJob.id), tr ? "Taşınamadı." : "Couldn't move.")}
                    disabled={busy !== null}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-primary/40 py-2 text-[12px] font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    {tr ? `“${betterJob.title}” ilanına taşı` : `Move to “${betterJob.title}”`}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {live && deletesOn && (
          <p className="text-[11.5px] text-muted-foreground">
            {tr ? "İşlem yapılmazsa otomatik silinme tarihi" : "Deleted automatically if left untouched, on"}: {formatDate(deletesOn, { day: "2-digit", month: "short", year: "numeric" }, lang)}
          </p>
        )}

        {/* Interviews */}
        {candidateInterviews.length > 0 && (
          <div>
            <p className="label-mono text-muted-foreground">{tr ? "Mülakatlar" : "Interviews"}</p>
            <div className="mt-2 space-y-2">
              {candidateInterviews.map((i) => (
                <div key={i.id} className="rounded-xl border border-border bg-muted/30 p-2.5">
                  <p className="text-[12.5px] font-medium">{formatWhen(i, lang)}</p>
                  <div className="mt-1">
                    <InviteActions interview={i} candidate={candidate} compact />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stage stepper */}
        <div>
          <p className="label-mono text-muted-foreground">{lang === "tr" ? "Aşama" : "Stage"}</p>
          <div className="mt-2.5 flex items-center gap-1">
            {STAGES.map((st, i) => {
              const done = i <= stageIdx;
              return (
                <button
                  key={st}
                  onClick={() => onAdvance(candidate.id, st)}
                  title={t(STAGE_META[st].label)}
                  className="group flex flex-1 flex-col items-center gap-1"
                >
                  <span
                    className="h-1.5 w-full rounded-full transition-colors"
                    style={{ background: done ? STAGE_META[st].color : "var(--color-muted)" }}
                  />
                  <span className={cn("text-[9.5px] font-medium", done ? "text-foreground" : "text-muted-foreground")}>
                    {t(STAGE_META[st].label)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div>
          <p className="label-mono text-muted-foreground">{tr ? "Notlar" : "Notes"}</p>
          {candidate.notes && candidate.notes.length > 0 && (
            <div className="mt-2.5 space-y-2.5">
              {candidate.notes.map((n, i) => (
                <div key={i} className="rounded-xl border border-border bg-muted/30 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold">{n.who}</span>
                    <span className="text-[10.5px] text-muted-foreground">{formatDate(n.at, { day: "2-digit", month: "short" }, lang)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-foreground/90">{t(n.text)}</p>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={saveNote} className="mt-2.5 space-y-2">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={2}
              placeholder={tr ? "Görüşme notu, izlenim, sonraki adım…" : "Interview note, impression, next step…"}
              aria-label={tr ? "Not ekle" : "Add a note"}
              className="w-full rounded-lg border border-input bg-card px-3 py-2 text-[12.5px] text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!note.trim() || busy !== null}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary/10 px-3 py-1.5 text-[12px] font-semibold text-primary transition-colors hover:bg-primary/15 disabled:cursor-default disabled:opacity-50"
              >
                {busy === "note" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {tr ? "Notu kaydet" : "Save note"}
              </button>
            </div>
          </form>
        </div>

        {actionError && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive">
            {actionError}
          </p>
        )}

        {candidate.rejectedAt && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12.5px] font-medium text-destructive">
            <span>{tr ? "Reddedildi" : "Rejected"} · {formatDate(candidate.rejectedAt, { day: "2-digit", month: "short" }, lang)}</span>
            <button
              onClick={() => act("reject", () => setRejected(candidate.id, false), tr ? "Geri alınamadı." : "Couldn't undo.")}
              disabled={busy !== null}
              className="cursor-pointer underline underline-offset-2 disabled:opacity-50"
            >
              {tr ? "Geri al" : "Undo"}
            </button>
          </div>
        )}
        {accepted && !candidate.rejectedAt && (
          <p className="rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-[12.5px] font-medium text-success">{tr ? "Kabul e-postası gönderildi" : "Acceptance email sent"}</p>
        )}
        {deciding && <OutcomePanel key={deciding} kind={deciding} candidate={candidate} onDone={() => setDeciding(null)} />}

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => openDialog({ type: "interview", candidateId: candidate.id })}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary py-2.5 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <CalendarPlus className="h-4 w-4" />
            {tr ? "Mülakat planla" : "Schedule"}
          </button>
          <button
            onClick={() => {
              const next = STAGES[Math.min(stageIdx + 1, STAGES.length - 1)];
              onAdvance(candidate.id, next);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card py-2.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <Check className="h-4 w-4 text-success" />
            {tr ? "İlerlet" : "Advance"}
          </button>
        </div>
        {!deciding && !candidate.rejectedAt && (
          <div className="flex gap-2">
            {!accepted && (
              <button
                onClick={() => setDeciding("hire")}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <Mail className="h-3.5 w-3.5 text-success" />
                {tr ? "Adayı kabul et" : "Accept"}
              </button>
            )}
            <button
              onClick={() => setDeciding("reject")}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <Mail className="h-3.5 w-3.5 text-destructive" />
              {tr ? "Adayı reddet" : "Reject"}
            </button>
          </div>
        )}
        <button
          onClick={remove}
          disabled={busy !== null}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-[12.5px] font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
        >
          {busy === "delete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
          {tr ? "Adayı sil" : "Delete candidate"}
        </button>
      </div>
    </aside>
  );
}
