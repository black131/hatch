"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, Plus, X, FileUp, ChevronLeft, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { ScoreBadge, isUnscored } from "@/components/app/score";
import { CandidateDrawer } from "@/components/app/candidate-drawer";
import { WorkspaceNotice } from "@/components/app/workspace-notice";
import { useLang } from "@/components/i18n/language-provider";
import { cn, formatDate } from "@/lib/utils";
import { useWorkspace } from "@/lib/data/workspace";
import { STAGES, STAGE_META, SOURCE_META, type Stage } from "@/lib/demo/data";

const PAGE_SIZE = 25;

export default function CandidatesPage() {
  return (
    <Suspense>
      <CandidatesView />
    </Suspense>
  );
}

function CandidatesView() {
  const { t, lang } = useLang();
  const { cvStays, candidates: allRows, jobs, loading, error, setStage, openDialog } = useWorkspace();
  const jobFilter = useSearchParams().get("job");
  const filterJob = jobFilter ? jobs.find((j) => j.id === jobFilter) : undefined;
  const rows = filterJob ? allRows.filter((c) => c.jobId === filterJob.id) : allRows;
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<Stage | "all" | "rejected">("all");
  const [page, setPage] = useState(1);

  const selectedCandidate = rows.find((c) => c.id === selected) ?? null;

  const advance = setStage;

  const filtered = rows
    .filter((c) => stageFilter === "all" || (stageFilter === "rejected" ? Boolean(c.rejectedAt) : c.stage === stageFilter && !c.rejectedAt))
    .filter((c) => !query || c.name.toLowerCase().includes(query.toLowerCase()) || c.role.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.score - a.score);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="mx-auto max-w-[1500px] animate-fade-in">
      <div className={cn("grid gap-6", selectedCandidate ? "xl:grid-cols-[1fr_360px]" : "grid-cols-1")}>
        <div className="min-w-0 space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">{lang === "tr" ? "Adaylar" : "Candidates"}</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {cvStays ? (lang === "tr" ? "Tüm adaylarınız. Kayıtlar ve CV'ler şirketinizin kendi sunucusunda." : "All your candidates. Records and CVs are on your company's own server.") : lang === "tr" ? "Yapay zekâ uyum puanına göre sıralanmış tüm adaylar." : "Every candidate, ranked by AI match score."}
              </p>
            </div>
            <button
              onClick={() => openDialog({ type: "import" })}
              className="ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-[13px] font-semibold text-foreground shadow-pill transition-colors hover:bg-muted"
            >
              <FileUp className="h-4 w-4 text-primary" />
              {lang === "tr" ? "CV'leri içe aktar" : "Import CVs"}
            </button>            <button
              onClick={() => openDialog({ type: "candidate" })}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              {lang === "tr" ? "Aday ekle" : "Add candidate"}
            </button>
          </div>

          <WorkspaceNotice loading={loading} error={error} />

          {filterJob && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">{lang === "tr" ? "İlan:" : "Role:"}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/[0.06] px-3 py-1 font-medium text-primary">
                {filterJob.title}
                <Link href="/candidates" aria-label={lang === "tr" ? "Filtreyi kaldır" : "Clear filter"} className="rounded-full hover:bg-primary/10">
                  <X className="h-3.5 w-3.5" />
                </Link>
              </span>
            </div>
          )}

          {/* Stage filter chips */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => { setStageFilter("all"); setPage(1); }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                stageFilter === "all" ? "border-primary/40 bg-primary/[0.06] text-primary" : "border-border bg-card text-foreground/70 hover:bg-muted",
              )}
            >
              {lang === "tr" ? "Tümü" : "All"}
              <span className="tnum text-[11px] opacity-70">{rows.length}</span>
            </button>
            {STAGES.map((s) => {
              const meta = STAGE_META[s];
              const count = rows.filter((c) => c.stage === s && !c.rejectedAt).length;
              return (
                <button
                  key={s}
                  onClick={() => { setStageFilter(s); setPage(1); }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                    stageFilter === s ? "border-primary/40 bg-primary/[0.06] text-primary" : "border-border bg-card text-foreground/70 hover:bg-muted",
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                  {t(meta.label)}
                  <span className="tnum text-[11px] opacity-70">{count}</span>
                </button>
              );
            })}
            <button
              onClick={() => { setStageFilter("rejected"); setPage(1); }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                stageFilter === "rejected" ? "border-primary/40 bg-primary/[0.06] text-primary" : "border-border bg-card text-foreground/70 hover:bg-muted",
              )}
            >
              {lang === "tr" ? "Reddedilenler" : "Rejected"}
              <span className="tnum text-[11px] opacity-70">{rows.filter((c) => c.rejectedAt).length}</span>
            </button>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border p-4">
              <div className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                  placeholder={lang === "tr" ? "İsme veya role göre ara…" : "Search name or role…"}
                  className="w-44 bg-transparent text-foreground placeholder:text-muted-foreground/70 focus:outline-none sm:w-64"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="label-mono py-2.5 pl-4 font-medium text-muted-foreground">{lang === "tr" ? "Aday" : "Candidate"}</th>
                    <th className="label-mono py-2.5 font-medium text-muted-foreground">{lang === "tr" ? "Rol" : "Role"}</th>
                    <th className="label-mono py-2.5 text-center font-medium text-muted-foreground">{lang === "tr" ? "Puan" : "AI match"}</th>
                    <th className="label-mono py-2.5 font-medium text-muted-foreground">{lang === "tr" ? "Aşama" : "Stage"}</th>
                    <th className="label-mono py-2.5 font-medium text-muted-foreground">{lang === "tr" ? "Kaynak" : "Source"}</th>
                    <th className="label-mono py-2.5 pr-4 text-right font-medium text-muted-foreground">{lang === "tr" ? "Tarih" : "Applied"}</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((c) => {
                    const meta = STAGE_META[c.stage];
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelected(c.id)}
                        className={cn(
                          "cursor-pointer border-b border-border/60 transition-colors last:border-0",
                          c.id === selected ? "bg-primary/[0.04]" : "hover:bg-muted/50",
                        )}
                      >
                        <td className="py-3 pl-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={c.name} size={32} />
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 font-semibold leading-tight">{c.name} {c.sample && <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">{lang === "tr" ? "örnek" : "sample"}</span>}</p>
                              <p className="truncate text-xs text-muted-foreground">{[c.location, c.experience].filter(Boolean).join(" · ")}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-[13px]">{c.role}</td>
                        <td className="py-3 text-center"><ScoreBadge score={c.score} pending={isUnscored(c)} /></td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex items-center gap-1.5 text-[13px]">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                            {c.rejectedAt ? (lang === "tr" ? "Reddedildi" : "Rejected") : t(meta.label)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-[13px] text-muted-foreground">{t(SOURCE_META[c.source])}</td>
                        <td className="py-3 pr-4 text-right">
                          <span className="tnum whitespace-nowrap text-[12.5px] text-muted-foreground">
                            {formatDate(c.appliedAt, { day: "2-digit", month: "short" }, lang)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                        {lang === "tr" ? "Aday bulunamadı." : "No candidates found."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {filtered.length > PAGE_SIZE && (
              <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-[12.5px] text-muted-foreground">
                <span className="tnum">
                  {lang === "tr"
                    ? `${filtered.length} adaydan ${(current - 1) * PAGE_SIZE + 1}-${Math.min(current * PAGE_SIZE, filtered.length)} arası`
                    : `${(current - 1) * PAGE_SIZE + 1}-${Math.min(current * PAGE_SIZE, filtered.length)} of ${filtered.length}`}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage(current - 1)}
                    disabled={current === 1}
                    aria-label={lang === "tr" ? "Önceki sayfa" : "Previous page"}
                    className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-border bg-card hover:bg-muted disabled:cursor-default disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="tnum px-1">{current} / {pages}</span>
                  <button
                    onClick={() => setPage(current + 1)}
                    disabled={current === pages}
                    aria-label={lang === "tr" ? "Sonraki sayfa" : "Next page"}
                    className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-border bg-card hover:bg-muted disabled:cursor-default disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {selectedCandidate && (
          <CandidateDrawer candidate={selectedCandidate} onClose={() => setSelected(null)} onAdvance={advance} />
        )}
      </div>
    </div>
  );
}
