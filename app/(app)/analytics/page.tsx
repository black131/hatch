"use client";

import { useMemo, useState } from "react";
import { FunnelChart } from "@/components/app/charts";
import { WorkspaceNotice } from "@/components/app/workspace-notice";
import { useLang } from "@/components/i18n/language-provider";
import { useWorkspace } from "@/lib/data/workspace";
import { STAGES, STAGE_META, SOURCE_META, type Candidate } from "@/lib/demo/data";
import { cn, isUnscored } from "@/lib/utils";

const DAY = 86_400_000;
const reached = (c: Candidate, stage: (typeof STAGES)[number]) => STAGES.indexOf(c.stage) >= STAGES.indexOf(stage);
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");
const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

export default function AnalyticsPage() {
  const { lang, t } = useLang();
  const { candidates, jobs, interviews, loading, error } = useWorkspace();
  const [now] = useState(() => Date.now());
  const tr = lang === "tr";

  const stats = useMemo(() => {
    const last30 = candidates.filter((c) => now - new Date(c.appliedAt).getTime() <= 30 * DAY);
    const interviewed = candidates.filter((c) => reached(c, "interview"));
    const hired = candidates.filter((c) => c.stage === "hired");
    const scored = candidates.filter((c) => c.aiStatus === "done").map((c) => c.score);

    const sources = Object.keys(SOURCE_META)
      .map((source) => {
        const rows = candidates.filter((c) => c.source === source);
        return {
          source,
          total: rows.length,
          avgScore: avg(rows.filter((c) => !isUnscored(c)).map((c) => c.score)),
          interview: rows.filter((c) => reached(c, "interview")).length,
          hired: rows.filter((c) => c.stage === "hired").length,
        };
      })
      .filter((s) => s.total > 0)
      .sort((a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0));

    const perJob = jobs
      .map((j) => {
        const rows = candidates.filter((c) => c.jobId === j.id);
        return {
          job: j,
          total: rows.length,
          avgScore: avg(rows.filter((c) => !isUnscored(c)).map((c) => c.score)),
          interview: rows.filter((c) => c.stage === "interview").length,
          offer: rows.filter((c) => c.stage === "offer").length,
          hired: rows.filter((c) => c.stage === "hired").length,
          daysOpen: Math.max(0, Math.round((now - new Date(j.openedAt).getTime()) / DAY)),
        };
      })
      .sort((a, b) => b.total - a.total);

    // Applications per week, last 8 weeks (oldest first).
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const end = now - (7 - i) * 7 * DAY;
      const start = end - 7 * DAY;
      return {
        start,
        count: candidates.filter((c) => {
          const at = new Date(c.appliedAt).getTime();
          return at > start && at <= end;
        }).length,
      };
    });

    const funnel = STAGES.map((stage) => ({ stage, value: candidates.filter((c) => reached(c, stage)).length }));

    return { last30, interviewed, hired, scored, sources, perJob, weeks, funnel };
  }, [candidates, jobs, now]);

  const upcoming = interviews.filter((i) => new Date(i.startsAt).getTime() >= now).length;
  const maxWeek = Math.max(1, ...stats.weeks.map((w) => w.count));
  const top = stats.funnel[0]?.value || 1;

  const kpis = [
    { label: tr ? "Son 30 günde başvuru" : "Applications (30 days)", value: String(stats.last30.length) },
    { label: tr ? "Mülakata kalma oranı" : "Reached interview", value: pct(stats.interviewed.length, candidates.length) },
    { label: tr ? "İşe alınan" : "Hired", value: String(stats.hired.length) },
    { label: tr ? "Ort. AI skoru" : "Avg AI score", value: avg(stats.scored)?.toString() ?? "—" },
    { label: tr ? "Yaklaşan mülakat" : "Upcoming interviews", value: String(upcoming) },
  ];

  return (
    <div className="mx-auto max-w-[1300px] animate-fade-in space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">{tr ? "İşe alım analitiği" : "Hiring analytics"}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {tr ? "Hangi kanalın en iyi adayları getirdiğini ve ilanlarınızın nasıl ilerlediğini görün." : "See which channels bring your best candidates and how each role is progressing."}
        </p>
      </div>

      <WorkspaceNotice loading={loading} error={error} />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <p className="text-[12.5px] font-medium text-muted-foreground">{k.label}</p>
            <p className="mt-2 tnum text-2xl font-bold leading-none">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <h2 className="font-display text-[15px] font-semibold tracking-tight">{tr ? "Haftalık başvurular" : "Weekly applications"}</h2>
          <p className="text-xs text-muted-foreground">{tr ? "Son 8 hafta" : "Last 8 weeks"}</p>
          <div className="mt-4 flex h-44 items-end gap-2">
            {stats.weeks.map((w) => (
              <div key={w.start} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="tnum text-[11px] text-muted-foreground">{w.count}</span>
                <div className="w-full rounded-t-md" style={{ height: `${Math.max(4, (w.count / maxWeek) * 120)}px`, background: "var(--grad-brand)", opacity: w.count ? 1 : 0.25 }} />
                <span className="text-[10px] text-muted-foreground">
                  {new Intl.DateTimeFormat(tr ? "tr-TR" : "en-GB", { day: "2-digit", month: "short" }).format(new Date(w.start + DAY))}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <h2 className="font-display text-[15px] font-semibold tracking-tight">{tr ? "Aşama dönüşümü" : "Stage conversion"}</h2>
          <p className="text-xs text-muted-foreground">{tr ? "Her aşamaya ulaşan aday sayısı · % ilk aşamaya göre, ↓ önceki aşamadan dönüşüm" : "Candidates who reached each stage · % of first stage, ↓ conversion from previous stage"}</p>
          <div className="mt-3">
            <FunnelChart
              height={200}
              data={stats.funnel.map((f, i) => ({
                label: t(STAGE_META[f.stage].label),
                value: f.value,
                color: STAGE_META[f.stage].color,
                pct: i === 0 ? "100%" : `${Math.round((f.value / top) * 100)}%`,
              }))}
            />
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="border-b border-border p-4">
          <h2 className="font-display text-[15px] font-semibold tracking-tight">{tr ? "Kaynak performansı" : "Source performance"}</h2>
          <p className="text-xs text-muted-foreground">{tr ? "Ortalama skora göre sıralı: hangi kanal en uygun adayları getiriyor?" : "Sorted by average score: which channel brings the best-fit candidates?"}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="label-mono py-2.5 pl-4 font-medium text-muted-foreground">{tr ? "Kaynak" : "Source"}</th>
                <th className="label-mono py-2.5 text-right font-medium text-muted-foreground">{tr ? "Aday" : "Candidates"}</th>
                <th className="label-mono py-2.5 text-right font-medium text-muted-foreground">{tr ? "Ort. skor" : "Avg score"}</th>
                <th className="label-mono py-2.5 text-right font-medium text-muted-foreground">{tr ? "Mülakata kalan" : "To interview"}</th>
                <th className="label-mono py-2.5 pr-4 text-right font-medium text-muted-foreground">{tr ? "İşe alınan" : "Hired"}</th>
              </tr>
            </thead>
            <tbody>
              {stats.sources.map((s, i) => (
                <tr key={s.source} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 pl-4 font-medium">
                    {t(SOURCE_META[s.source])}
                    {i === 0 && stats.sources.length > 1 && <span className="ml-2 rounded-full bg-success/10 px-2 py-0.5 text-[10.5px] font-semibold text-success">{tr ? "En iyi" : "Best"}</span>}
                  </td>
                  <td className="tnum py-2.5 text-right">{s.total}</td>
                  <td className="tnum py-2.5 text-right">{s.avgScore ?? "—"}</td>
                  <td className="tnum py-2.5 text-right">
                    {s.interview} <span className="text-muted-foreground">({pct(s.interview, s.total)})</span>
                  </td>
                  <td className="tnum py-2.5 pr-4 text-right">{s.hired}</td>
                </tr>
              ))}
              {stats.sources.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">{tr ? "Henüz aday yok." : "No candidates yet."}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="border-b border-border p-4">
          <h2 className="font-display text-[15px] font-semibold tracking-tight">{tr ? "İlan bazında" : "By role"}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="label-mono py-2.5 pl-4 font-medium text-muted-foreground">{tr ? "İlan" : "Role"}</th>
                <th className="label-mono py-2.5 text-right font-medium text-muted-foreground">{tr ? "Başvuru" : "Applicants"}</th>
                <th className="label-mono py-2.5 text-right font-medium text-muted-foreground">{tr ? "Ort. skor" : "Avg score"}</th>
                <th className="label-mono py-2.5 text-right font-medium text-muted-foreground">{tr ? "Mülakatta" : "Interview"}</th>
                <th className="label-mono py-2.5 text-right font-medium text-muted-foreground">{tr ? "Teklif" : "Offer"}</th>
                <th className="label-mono py-2.5 text-right font-medium text-muted-foreground">{tr ? "İşe alım" : "Hired"}</th>
                <th className="label-mono py-2.5 pr-4 text-right font-medium text-muted-foreground">{tr ? "Açık (gün)" : "Open (days)"}</th>
              </tr>
            </thead>
            <tbody>
              {stats.perJob.map((r) => (
                <tr key={r.job.id} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 pl-4">
                    <p className="font-medium">{r.job.title}</p>
                    <p className="text-xs text-muted-foreground">{t(r.job.dept)}</p>
                  </td>
                  <td className="tnum py-2.5 text-right">{r.total}</td>
                  <td className="tnum py-2.5 text-right">{r.avgScore ?? "—"}</td>
                  <td className="tnum py-2.5 text-right">{r.interview}</td>
                  <td className="tnum py-2.5 text-right">{r.offer}</td>
                  <td className={cn("tnum py-2.5 text-right", r.hired > 0 && "font-semibold text-success")}>{r.hired}</td>
                  <td className="tnum py-2.5 pr-4 text-right">{r.daysOpen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
