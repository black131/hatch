"use client";

import { useState } from "react";
import { X, CalendarPlus, Mail, MapPin, Briefcase, Check, Trash2, Loader2 } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { ScoreRing, SkillBar } from "@/components/app/score";
import { useLang } from "@/components/i18n/language-provider";
import { cn, formatDate } from "@/lib/utils";
import { useWorkspace } from "@/lib/data/workspace";
import { STAGE_META, SOURCE_META, STAGES, type Candidate, type Stage } from "@/lib/demo/data";

/**
 * Right-hand candidate detail drawer: AI résumé summary, score breakdown by
 * skill, the stage stepper, notes (add your own) and delete. The parent owns
 * selection + stage state; notes and delete go through the workspace.
 */
export function CandidateDrawer({
  candidate,
  onClose,
  onAdvance,
}: {
  candidate: Candidate;
  onClose: () => void;
  onAdvance: (id: string, stage: Stage) => void;
}) {
  const { t, lang } = useLang();
  const { addNote, deleteCandidate } = useWorkspace();
  const stageIdx = STAGES.indexOf(candidate.stage);
  const tr = lang === "tr";
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"note" | "delete" | null>(null);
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
    <aside className="animate-float-up xl:sticky xl:top-2 xl:self-start">
      <div className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-soft">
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
          <ScoreRing score={candidate.score} size={64} />
        </div>

        {/* Meta chips */}
        <div className="grid grid-cols-2 gap-2 text-[12.5px]">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground"><MapPin className="h-3.5 w-3.5" /> {candidate.location}</span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Briefcase className="h-3.5 w-3.5" /> {candidate.experience}</span>
          <span className="inline-flex items-center gap-1.5 truncate text-muted-foreground"><Mail className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{candidate.email}</span></span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">{t(SOURCE_META[candidate.source])}</span>
        </div>

        {/* AI résumé summary */}
        <div>
          <p className="label-mono text-muted-foreground">{candidate.skills.length ? (tr ? "AI özgeçmiş özeti" : "AI resume summary") : tr ? "Özet" : "Summary"}</p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-foreground/90">
            {t(candidate.summary) || <span className="text-muted-foreground">{tr ? "Özet girilmemiş." : "No summary yet."}</span>}
          </p>
        </div>

        {/* AI score breakdown by skill */}
        <div>
          <p className="label-mono text-muted-foreground">{lang === "tr" ? "AI skor kırılımı" : "AI score breakdown"}</p>
          {candidate.skills.length > 0 ? (
            <div className="mt-3 space-y-3">
              {candidate.skills.map((s) => (
                <SkillBar key={t(s.label)} label={t(s.label)} value={s.value} />
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-[12.5px] text-muted-foreground">
              {tr ? "Bu aday için AI değerlendirmesi henüz yapılmadı. Gösterilen skor sizin ön değerlendirmeniz." : "No AI assessment yet for this candidate. The score shown is your own initial assessment."}
            </p>
          )}
        </div>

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
                    <span className="text-[10.5px] text-muted-foreground">{formatDate(n.at, { day: "2-digit", month: "short" })}</span>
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

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            disabled
            title={tr ? "Takvim entegrasyonu yakında" : "Calendar integration coming soon"}
            className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-lg bg-muted py-2.5 text-[13px] font-semibold text-muted-foreground"
          >
            <CalendarPlus className="h-4 w-4" />
            {tr ? "Mülakat · Yakında" : "Schedule · Soon"}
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
