"use client";

import { cn } from "@/lib/utils";
import { useLang } from "@/components/i18n/language-provider";

/** Map a 0-100 match score to a color band (low / mid / high). */
export function scoreColor(score: number) {
  if (score >= 85) return "var(--score-high)";
  if (score >= 72) return "var(--score-mid)";
  return "var(--score-low)";
}

/** Map a 0-100 match score to a tinted badge class. */
function scoreTone(score: number) {
  if (score >= 85) return "text-success bg-success/12";
  if (score >= 72) return "text-warning-foreground bg-warning/15";
  return "text-destructive bg-destructive/10";
}

/** No score yet: the AI has not finished and nobody entered one by hand. */
export const isUnscored = (c: { score: number; aiStatus?: string }) => c.score === 0 && c.aiStatus !== "done";

/** Small AI match-score badge — the number is always mono/tabular. */
export function ScoreBadge({ score, className, pending }: { score: number; className?: string; pending?: boolean }) {
  if (pending) {
    return <span className={cn("inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground", className)}>—</span>;
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
        scoreTone(score),
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: scoreColor(score) }} />
      <span className="tnum">{score}</span>
    </span>
  );
}

/** A round AI match-score gauge (inline SVG, no chart lib). */
export function ScoreRing({ score, size = 72, pending }: { score: number; size?: number; pending?: boolean }) {
  const { lang } = useLang();
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - score / 100);
  const color = scoreColor(score);
  return (
    <span className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-muted)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
        />
      </svg>
      <span className="absolute flex flex-col items-center leading-none">
        <span className="tnum text-lg font-bold" style={{ color: pending ? "var(--color-muted-foreground)" : color }}>{pending ? "—" : score}</span>
        <span className="text-[8px] font-medium uppercase tracking-wider text-muted-foreground">{lang === "tr" ? "puan" : "match"}</span>
      </span>
    </span>
  );
}

/** Horizontal skill bar used in the AI score breakdown. */
export function SkillBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[12.5px]">
        <span className="font-medium">{label}</span>
        <span className="tnum text-muted-foreground">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: scoreColor(value) }} />
      </div>
    </div>
  );
}
