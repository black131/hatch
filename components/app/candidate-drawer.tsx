"use client";

import { X, CalendarPlus, Mail, MapPin, Briefcase, Check } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { ScoreRing, SkillBar } from "@/components/app/score";
import { useLang } from "@/components/i18n/language-provider";
import { cn, formatDate } from "@/lib/utils";
import { STAGE_META, SOURCE_META, STAGES, type Candidate, type Stage } from "@/lib/demo/data";

/**
 * Right-hand candidate detail drawer: AI résumé summary, score breakdown by
 * skill, the stage stepper, notes and a schedule-interview action. Pure
 * presentation — the parent owns selection + stage state.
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
  const stageIdx = STAGES.indexOf(candidate.stage);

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
          <p className="label-mono text-muted-foreground">{lang === "tr" ? "AI özgeçmiş özeti" : "AI resume summary"}</p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-foreground/90">{t(candidate.summary)}</p>
        </div>

        {/* AI score breakdown by skill */}
        <div>
          <p className="label-mono text-muted-foreground">{lang === "tr" ? "AI skor kırılımı" : "AI score breakdown"}</p>
          <div className="mt-3 space-y-3">
            {candidate.skills.map((s) => (
              <SkillBar key={t(s.label)} label={t(s.label)} value={s.value} />
            ))}
          </div>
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
        {candidate.notes && candidate.notes.length > 0 && (
          <div>
            <p className="label-mono text-muted-foreground">{lang === "tr" ? "Notlar" : "Notes"}</p>
            <div className="mt-2.5 space-y-2.5">
              {candidate.notes.map((n, i) => (
                <div key={i} className="rounded-xl border border-border bg-muted/30 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold">{n.who}</span>
                    <span className="text-[10.5px] text-muted-foreground">{formatDate(n.at, { day: "2-digit", month: "short" })}</span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-foreground/90">{t(n.text)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary py-2.5 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90">
            <CalendarPlus className="h-4 w-4" />
            {lang === "tr" ? "Mülakat planla" : "Schedule"}
          </button>
          <button
            onClick={() => {
              const next = STAGES[Math.min(stageIdx + 1, STAGES.length - 1)];
              onAdvance(candidate.id, next);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card py-2.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <Check className="h-4 w-4 text-success" />
            {lang === "tr" ? "İlerlet" : "Advance"}
          </button>
        </div>
      </div>
    </aside>
  );
}
