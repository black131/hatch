"use client";

import { useId } from "react";

/* ── Hiring funnel chart — stacked tapering bars (bespoke inline SVG) ───────────
   Each stage is a centered horizontal bar whose width is proportional to its
   count; together they read as a funnel from Applied (widest) down to Hired.    */
export function FunnelChart({
  data,
  height = 200,
}: {
  data: { label: string; value: number; color: string; pct?: string }[];
  height?: number;
}) {
  // Label on the left, proportional bar in the middle, count and share of the
  // first stage on the right, so nothing is ever drawn on top of a bar that is
  // too narrow to hold it (the old centered layout lost text on small stages).
  const max = Math.max(...data.map((d) => d.value)) || 1;
  const first = data[0]?.value || 0;
  return (
    <ul className="flex flex-col justify-between gap-2" style={{ minHeight: height }}>
      {data.map((d, i) => {
        const prev = i > 0 ? data[i - 1].value : 0;
        const share = first > 0 ? Math.round((d.value / first) * 100) : 0;
        const step = i > 0 && prev > 0 ? Math.round((d.value / prev) * 100) : null;
        return (
          <li key={d.label} className="grid grid-cols-[84px_1fr_auto] items-center gap-3">
            <span className="truncate text-[13px] font-medium">{d.label}</span>
            <span className="relative h-7 overflow-hidden rounded-md bg-muted/70">
              <span
                className="absolute inset-y-0 left-0 rounded-md"
                style={{ width: `${d.value > 0 ? Math.max(3, (d.value / max) * 100) : 0}%`, background: d.color, opacity: 0.9 }}
              />
            </span>
            <span className="flex w-[96px] items-baseline justify-end gap-1.5 tabular-nums">
              <span className="text-sm font-semibold">{d.value}</span>
              <span className="text-[11px] text-muted-foreground">{i === 0 ? "100%" : `${share}%`}</span>
              {step !== null && <span className="text-[10px] text-muted-foreground/70">↓{step}%</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ── Mini line chart with a soft area fill (bespoke inline SVG) ────────────── */
export function MiniLineChart({
  data,
  color = "var(--color-primary)",
  height = 56,
  className,
}: {
  data: number[];
  color?: string;
  height?: number;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const w = 200;
  const h = height;
  const pad = 4;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const step = (w - pad * 2) / (data.length - 1);
  const pts = data.map((v, i) => {
    const x = pad + i * step;
    const y = pad + (1 - (v - min) / span) * (h - pad * 2);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${h - pad} L${pts[0][0].toFixed(1)} ${h - pad} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} preserveAspectRatio="none" style={{ width: "100%", height }}>
      <defs>
        <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fill-${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.6" fill={color} />
    </svg>
  );
}

/* ── Horizontal bar list (candidates-by-source breakdown) ───────────────────── */
export function BarBreakdown({
  data,
  format = (n) => String(n),
}: {
  data: { label: string; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(...data.map((d) => d.value)) || 1;
  return (
    <div className="space-y-3.5">
      {data.map((d) => (
        <div key={d.label}>
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-medium">{d.label}</span>
            <span className="tnum text-muted-foreground">{format(d.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full" style={{ width: `${(d.value / max) * 100}%`, background: "var(--grad-brand)" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Multi-color segmented bar (e.g. pipeline composition) ──────────────────── */
export function SegmentedBar({
  segments,
  className,
}: {
  segments: { label: string; value: number; color: string }[];
  className?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div className={className}>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
        {segments.map((s, i) => (
          <span
            key={s.label}
            title={`${s.label} · ${s.value}`}
            style={{ width: `${(s.value / total) * 100}%`, background: s.color, marginLeft: i === 0 ? 0 : 1.5 }}
            className="h-full first:rounded-l-full last:rounded-r-full"
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {segments.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
            {s.label}
            <span className="tnum text-foreground/70">{s.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
