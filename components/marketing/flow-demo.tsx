"use client";

import { useEffect, useState } from "react";
import { Check, ChevronRight, RotateCcw, Sparkles } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { ScoreRing } from "@/components/app/score";
import { useLang } from "@/components/i18n/language-provider";
import { cn } from "@/lib/utils";
import { flowDemo, STAGES, STAGE_META } from "@/lib/demo/data";

/**
 * Interactive landing demo: a candidate is scored by AI, then advanced through
 * the pipeline one stage at a time. The funnel bar at the bottom fills as they
 * progress. Pure useState, no deps. The score counts up on mount.
 */
export function FlowDemo() {
  const { t, lang } = useLang();
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const target = flowDemo.candidate.score;

  // count the AI match score up to its target once.
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      setScore(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const current = flowDemo.steps[step];
  const stageIdx = STAGES.indexOf(current.stage);

  function next() {
    setStep((s) => Math.min(s + 1, flowDemo.steps.length - 1));
  }
  function reset() {
    setStep(0);
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-pop sm:p-6">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
          <Sparkles className="h-3 w-3" />
          {lang === "tr" ? "AI eleme" : "AI screening"}
        </span>
        <button
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3" />
          {lang === "tr" ? "Sıfırla" : "Reset"}
        </button>
      </div>

      {/* Candidate card with the animated score ring */}
      <div className="mt-5 flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
        <Avatar name={flowDemo.candidate.name} size={48} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">{flowDemo.candidate.name}</p>
          <p className="truncate text-xs text-muted-foreground">{flowDemo.candidate.role}</p>
          <span className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: STAGE_META[current.stage].color }} />
            {t(STAGE_META[current.stage].label)}
          </span>
        </div>
        <ScoreRing score={score} size={66} />
      </div>

      {/* Current step caption */}
      <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-primary/30 bg-primary/[0.05] p-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          {step === flowDemo.steps.length - 1 ? <Check className="h-4 w-4" strokeWidth={3} /> : <span className="tnum text-[12px] font-bold">{step + 1}</span>}
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold leading-tight">{t(current.label)}</p>
          <p className="truncate text-[11px] text-muted-foreground">{t(current.sub)}</p>
        </div>
      </div>

      {/* Advance button */}
      <button
        onClick={next}
        disabled={step === flowDemo.steps.length - 1}
        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary py-2.5 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {step === flowDemo.steps.length - 1
          ? lang === "tr" ? "İşe alındı 🎉" : "Hired 🎉"
          : lang === "tr" ? "Bir aşama ilerlet" : "Advance one stage"}
        {step < flowDemo.steps.length - 1 && <ChevronRight className="h-4 w-4" />}
      </button>

      {/* Funnel bar that fills as the candidate progresses */}
      <div className="mt-5">
        <p className="label-mono mb-2 text-muted-foreground">{lang === "tr" ? "Pipeline ilerlemesi" : "Pipeline progress"}</p>
        <div className="flex items-center gap-1">
          {STAGES.map((s, i) => {
            const reached = i <= stageIdx;
            return (
              <div key={s} className="flex flex-1 flex-col items-center gap-1">
                <span
                  className={cn("h-2 w-full rounded-full transition-all duration-500", reached && "pop-in")}
                  style={{ background: reached ? STAGE_META[s].color : "var(--color-muted)" }}
                />
                <span className={cn("text-[9px] font-medium transition-colors", reached ? "text-foreground" : "text-muted-foreground")}>
                  {t(STAGE_META[s].label)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
