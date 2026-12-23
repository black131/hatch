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
  const w = 360;
  const max = Math.max(...data.map((d) => d.value)) || 1;
  const rowH = height / data.length;
  const barH = rowH * 0.56;
  const minW = 0.16; // floor so the last stage is still visible

  return (
    <svg viewBox={`0 0 ${w} ${height}`} style={{ width: "100%", height }} preserveAspectRatio="xMidYMid meet">
      {data.map((d, i) => {
        const frac = Math.max(minW, d.value / max);
        const bw = frac * (w - 40);
        const x = (w - bw) / 2;
        const y = i * rowH + (rowH - barH) / 2;
        return (
          <g key={d.label}>
            <rect x={x} y={y} width={bw} height={barH} rx={6} fill={d.color} opacity={0.9} />
            <text x={w / 2} y={y + barH / 2 - 2} textAnchor="middle" dominantBaseline="middle" fontSize="11" fontWeight={600} fill="#fff" fontFamily="var(--font-sans)">
              {d.label}
            </text>
            <text x={w / 2} y={y + barH / 2 + 11} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#fff" fillOpacity={0.85} fontFamily="var(--font-mono)">
              {d.value}{d.pct ? ` · ${d.pct}` : ""}
            </text>
          </g>
        );
      })}
    </svg>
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
