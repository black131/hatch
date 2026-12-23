"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Search,
  Filter,
  ArrowUpDown,
  Sparkles,
  Plus,
  Briefcase,
} from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { ScoreBadge } from "@/components/app/score";
import { FunnelChart, BarBreakdown } from "@/components/app/charts";
import { CandidateDrawer } from "@/components/app/candidate-drawer";
import { WorkspaceNotice } from "@/components/app/workspace-notice";
import { Icon } from "@/components/ui/icon";
import { useLang } from "@/components/i18n/language-provider";
import { cn, formatDate } from "@/lib/utils";
import {
  useWorkspace,
  applicantCount,
  workspaceKpis,
  workspaceFunnel,
  workspaceSources,
} from "@/lib/data/workspace";
import {
  funnelMeta,
  screeningMeta,
  STAGES,
  STAGE_META,
  SOURCE_META,
  type Candidate,
  type Stage,
} from "@/lib/demo/data";

const JOB_STATUS: Record<string, { tr: string; en: string; tone: string }> = {
  open: { tr: "açık", en: "open", tone: "text-success bg-success/10" },
  interviewing: { tr: "mülakatta", en: "interviewing", tone: "text-info bg-info/10" },
  paused: { tr: "duraklatıldı", en: "paused", tone: "text-warning-foreground bg-warning/15" },
  closed: { tr: "kapalı", en: "closed", tone: "text-muted-foreground bg-muted" },
};

export default function DashboardPage() {
  const { t, lang } = useLang();

  // Single source of truth for candidate state — moving cards updates it (and Supabase when live).
  const { candidates: rows, jobs, loading, error, live, setStage } = useWorkspace();
  const [picked, setPicked] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [query, setQuery] = useState("");

  // Until the user picks someone, spotlight the top-scored candidate.
  const selected = picked ?? [...rows].sort((a, b) => b.score - a.score)[0]?.id ?? null;
  const setSelected = setPicked;
  const selectedCandidate = rows.find((c) => c.id === selected) ?? null;

  const advance = setStage;

  // Move a kanban card one stage forward / back (the "drag-feel" affordance).
  function step(id: string, dir: 1 | -1) {
    const c = rows.find((r) => r.id === id);
    if (!c) return;
    const i = STAGES.indexOf(c.stage);
    setStage(id, STAGES[Math.min(Math.max(i + dir, 0), STAGES.length - 1)]);
  }
  const moveForward = (id: string) => step(id, 1);
  const moveBack = (id: string) => step(id, -1);

  const kpis = workspaceKpis(rows, jobs, live);
  const funnel = workspaceFunnel(rows, live);
  const sourceBreakdown = workspaceSources(rows, live);
  const funnelTop = funnel[0].value || 1;

  const byStage = useMemo(() => {
    const map: Record<Stage, Candidate[]> = { applied: [], screening: [], interview: [], offer: [], hired: [] };
    for (const c of rows) map[c.stage].push(c);
    for (const s of STAGES) map[s].sort((a, b) => b.score - a.score);
    return map;
  }, [rows]);

  const tableRows = rows
    .filter((c) => !query || c.name.toLowerCase().includes(query.toLowerCase()) || c.role.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.score - a.score);

  const topMatches = [...rows].sort((a, b) => b.score - a.score).slice(0, 4);

  const funnelData = funnel.map((f, i) => ({
    label: t(STAGE_META[f.stage].label),
    value: f.value,
    color: STAGE_META[f.stage].color,
    pct: i === 0 ? "100%" : `${Math.round((f.value / funnelTop) * 100)}%`,
  }));

  return (
    <div className="mx-auto max-w-[1500px] animate-fade-in">
      <div className={cn("grid gap-6", drawerOpen ? "xl:grid-cols-[1fr_360px]" : "grid-cols-1")}>
        {/* ── Main column ──────────────────────────────────────────── */}
        <div className="min-w-0 space-y-6">
          {/* Page header */}
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                {lang === "tr" ? "İşe alım paneli" : "Recruiting"}
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {lang === "tr"
                  ? "Adayların pipeline'ı, AI eleme ve işe alım hunisi."
                  : "Your candidate pipeline, AI screening and hiring funnel."}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-[13px] font-medium text-foreground shadow-pill transition-colors hover:bg-muted">
                <Sparkles className="h-4 w-4 text-primary" />
                {lang === "tr" ? "Toplu ele" : "Bulk screen"}
              </button>
              <button className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90">
                <Plus className="h-4 w-4" />
                {lang === "tr" ? "Aday ekle" : "Add candidate"}
              </button>
            </div>
          </div>

          <WorkspaceNotice loading={loading} error={error} />

          {/* Stat row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {kpis.map((k) => {
              const up = (k.delta ?? 0) >= 0;
              // For time-to-hire, "down" is good — flip the tone.
              const good = k.icon === "timer" ? !up : up;
              return (
                <div key={t(k.label)} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon name={k.icon ?? "circle"} className="h-4 w-4" />
                    </span>
                    <p className="text-[12.5px] font-medium text-muted-foreground">{t(k.label)}</p>
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <p className="tnum text-2xl font-bold leading-none">{k.value}</p>
                    {k.delta !== undefined && k.delta !== 0 && (
                      <span className={cn("inline-flex items-center gap-0.5 text-[11px] font-semibold", good ? "text-success" : "text-destructive")}>
                        {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {Math.abs(k.delta).toFixed(1)}%
                      </span>
                    )}
                  </div>
                  {k.hint && <p className="mt-1.5 line-clamp-1 text-[11px] text-muted-foreground">{t(k.hint)}</p>}
                </div>
              );
            })}
          </div>

          {/* Pipeline kanban */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-[15px] font-semibold tracking-tight">
                  {lang === "tr" ? "Aday pipeline'ı" : "Candidate pipeline"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {lang === "tr" ? "Adayları aşamalar arasında ilerlet" : "Move candidates across stages"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
                {rows.length} {lang === "tr" ? "aday" : "candidates"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {STAGES.map((stage) => {
                const meta = STAGE_META[stage];
                const cards = byStage[stage];
                return (
                  <div key={stage} className="flex flex-col rounded-xl border border-border bg-muted/30 p-2.5">
                    <div className="mb-2 flex items-center gap-2 px-1">
                      <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                      <span className="text-[12.5px] font-semibold">{t(meta.label)}</span>
                      <span className="tnum ml-auto text-[11px] text-muted-foreground">{cards.length}</span>
                    </div>
                    <div className="space-y-2">
                      {cards.length === 0 && (
                        <p className="rounded-lg border border-dashed border-border px-2 py-4 text-center text-[11px] text-muted-foreground">
                          {lang === "tr" ? "Boş" : "Empty"}
                        </p>
                      )}
                      {cards.map((c) => {
                        const i = STAGES.indexOf(c.stage);
                        return (
                          <div
                            key={c.id}
                            onClick={() => {
                              setSelected(c.id);
                              setDrawerOpen(true);
                            }}
                            className={cn(
                              "group cursor-pointer rounded-lg border bg-card p-2.5 shadow-pill transition-colors",
                              c.id === selected ? "border-primary/50 ring-1 ring-primary/20" : "border-border hover:border-primary/30",
                            )}
                          >
                            <div className="flex items-start gap-2">
                              <Avatar name={c.name} size={28} />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[12.5px] font-semibold leading-tight">{c.name}</p>
                                <p className="truncate text-[10.5px] text-muted-foreground">{c.role}</p>
                              </div>
                              <ScoreBadge score={c.score} />
                            </div>
                            {/* move controls (drag-feel) */}
                            <div className="mt-2 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100">
                              <button
                                onClick={(e) => { e.stopPropagation(); moveBack(c.id); }}
                                disabled={i === 0}
                                className="rounded-md px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30"
                              >
                                ← {lang === "tr" ? "geri" : "back"}
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); moveForward(c.id); }}
                                disabled={i === STAGES.length - 1}
                                className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-primary transition-colors hover:bg-primary/10 disabled:opacity-30"
                              >
                                {lang === "tr" ? "ilerle" : "advance"} →
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Candidates table */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border p-4">
              <h2 className="font-display text-[15px] font-semibold tracking-tight">
                {lang === "tr" ? "Adaylar" : "Candidates"}
              </h2>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <div className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={lang === "tr" ? "İsme veya role göre ara…" : "Search name or role…"}
                    className="w-32 bg-transparent text-foreground placeholder:text-muted-foreground/70 focus:outline-none sm:w-44"
                  />
                </div>
                <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted">
                  <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                  {lang === "tr" ? "Filtre" : "Filter"}
                </button>
                <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted">
                  <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                  {lang === "tr" ? "Skora göre" : "By score"}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="label-mono py-2.5 pl-4 font-medium text-muted-foreground">{lang === "tr" ? "Aday" : "Candidate"}</th>
                    <th className="label-mono py-2.5 font-medium text-muted-foreground">{lang === "tr" ? "Rol" : "Role"}</th>
                    <th className="label-mono py-2.5 text-center font-medium text-muted-foreground">{lang === "tr" ? "AI uyum" : "AI match"}</th>
                    <th className="label-mono py-2.5 font-medium text-muted-foreground">{lang === "tr" ? "Aşama" : "Stage"}</th>
                    <th className="label-mono py-2.5 font-medium text-muted-foreground">{lang === "tr" ? "Kaynak" : "Source"}</th>
                    <th className="label-mono py-2.5 pr-4 text-right font-medium text-muted-foreground">{lang === "tr" ? "Tarih" : "Applied"}</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((c) => {
                    const isSel = c.id === selected;
                    const meta = STAGE_META[c.stage];
                    return (
                      <tr
                        key={c.id}
                        onClick={() => {
                          setSelected(c.id);
                          setDrawerOpen(true);
                        }}
                        className={cn(
                          "cursor-pointer border-b border-border/60 transition-colors last:border-0",
                          isSel ? "bg-primary/[0.04]" : "hover:bg-muted/50",
                        )}
                      >
                        <td className="py-3 pl-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={c.name} size={32} />
                            <div className="min-w-0">
                              <p className="font-semibold leading-tight">{c.name}</p>
                              <p className="truncate text-xs text-muted-foreground">{c.location}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-[13px]">{c.role}</td>
                        <td className="py-3 text-center"><ScoreBadge score={c.score} /></td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex items-center gap-1.5 text-[13px]">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                            {t(meta.label)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-[13px] text-muted-foreground">{t(SOURCE_META[c.source])}</td>
                        <td className="py-3 pr-4 text-right">
                          <span className="tnum whitespace-nowrap text-[12.5px] text-muted-foreground">
                            {formatDate(c.appliedAt, { day: "2-digit", month: "short" })}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Funnel + sources */}
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-[15px] font-semibold tracking-tight">{t(funnelMeta.title)}</h3>
                  <p className="text-xs text-muted-foreground">{t(funnelMeta.subtitle)}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
                  {Math.round((funnel[funnel.length - 1].value / funnelTop) * 100)}%
                  <span className="font-normal">{lang === "tr" ? "dönüşüm" : "convert"}</span>
                </span>
              </div>
              <div className="mt-3">
                <FunnelChart data={funnelData} height={200} />
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <h3 className="font-display text-[15px] font-semibold tracking-tight">
                {lang === "tr" ? "Kaynağa göre adaylar" : "Candidates by source"}
              </h3>
              <p className="text-xs text-muted-foreground">{lang === "tr" ? "Son 30 gün" : "Last 30 days"}</p>
              <div className="mt-4">
                <BarBreakdown data={sourceBreakdown.map((s) => ({ label: t(SOURCE_META[s.source]), value: s.value }))} />
              </div>
            </div>
          </div>

          {/* Jobs list */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="flex items-center justify-between border-b border-border p-4">
              <h3 className="font-display text-[15px] font-semibold tracking-tight">
                {lang === "tr" ? "Açık ilanlar" : "Open roles"}
              </h3>
              <Link href="/jobs" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                {lang === "tr" ? "Tümünü gör" : "View all"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-border/60">
              {jobs.slice(0, 4).map((j) => {
                const st = JOB_STATUS[j.status];
                return (
                  <Link key={j.id} href="/jobs" className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Briefcase className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{j.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{t(j.dept)} · {t(j.location)}</p>
                    </div>
                    <span className="tnum hidden text-[13px] text-muted-foreground sm:block">
                      {applicantCount(rows, j.id)} {lang === "tr" ? "başvuru" : "applicants"}
                    </span>
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize", st.tone)}>
                      {lang === "tr" ? st.tr : st.en}
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Right detail drawer ──────────────────────────────────── */}
        {drawerOpen && selectedCandidate ? (
          <div className="space-y-5">
            <CandidateDrawer
              candidate={selectedCandidate}
              onClose={() => setDrawerOpen(false)}
              onAdvance={advance}
            />

            {/* AI screening panel — top matches */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-[14px] font-semibold tracking-tight">{t(screeningMeta.title)}</h3>
                  <p className="text-[11px] text-muted-foreground">{t(screeningMeta.subtitle)}</p>
                </div>
              </div>
              <div className="mt-3.5 space-y-2.5">
                {topMatches.map((c, i) => (
                  <button
                    key={c.id}
                    onClick={() => { setSelected(c.id); setDrawerOpen(true); }}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-border bg-muted/30 p-2.5 text-left transition-colors hover:bg-muted/60"
                  >
                    <span className="tnum w-4 text-center text-[12px] font-bold text-muted-foreground">{i + 1}</span>
                    <Avatar name={c.name} size={30} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold leading-tight">{c.name}</p>
                      <p className="truncate text-[10.5px] text-muted-foreground">{c.role}</p>
                    </div>
                    <ScoreBadge score={c.score} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          !drawerOpen && (
            <></>
          )
        )}
      </div>
    </div>
  );
}
