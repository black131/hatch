"use client";

import Link from "next/link";
import { Plus, Users, MapPin, Briefcase, ArrowUpRight } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { ScoreBadge, isUnscored } from "@/components/app/score";
import { WorkspaceNotice } from "@/components/app/workspace-notice";
import { useLang } from "@/components/i18n/language-provider";
import { cn, formatDate } from "@/lib/utils";
import { useWorkspace, applicantCount } from "@/lib/data/workspace";
import type { Job } from "@/lib/demo/data";

const JOB_STATUS: Record<string, { tr: string; en: string; tone: string }> = {
  open: { tr: "açık", en: "open", tone: "text-success bg-success/10" },
  interviewing: { tr: "mülakatta", en: "interviewing", tone: "text-info bg-info/10" },
  paused: { tr: "duraklatıldı", en: "paused", tone: "text-warning-foreground bg-warning/15" },
  closed: { tr: "kapalı", en: "closed", tone: "text-muted-foreground bg-muted" },
};

export default function JobsPage() {
  const { t, lang } = useLang();
  const { jobs, candidates, loading, error, live, setJobStatus, openDialog } = useWorkspace();
  const activeJobs = jobs.filter((j) => j.status !== "closed");

  return (
    <div className="mx-auto max-w-[1500px] animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{lang === "tr" ? "İlanlar" : "Jobs"}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {lang === "tr" ? "Açık roller, başvuru sayıları ve durumları." : "Open roles, applicant counts and status."}
          </p>
        </div>
        <button
          onClick={() => openDialog({ type: "job" })}
          className="ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          {lang === "tr" ? "İlan aç" : "Post a role"}
        </button>
      </div>

      <WorkspaceNotice loading={loading} error={error} />

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: { tr: "Açık ilanlar", en: "Open roles" }, value: String(activeJobs.filter((j) => j.status !== "paused").length) },
          { label: { tr: "Toplam başvuru", en: "Total applicants" }, value: String(live ? candidates.length : candidates.length * 20 + 8) },
          { label: { tr: "Mülakatta", en: "In interview" }, value: String(jobs.filter((j) => j.status === "interviewing").length) },
          { label: { tr: "Ort. başvuru/ilan", en: "Avg per role" }, value: live ? (activeJobs.length ? (candidates.length / activeJobs.length).toFixed(1) : "0") : "49" },
        ].map((s) => (
          <div key={t(s.label)} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <p className="text-[12.5px] font-medium text-muted-foreground">{t(s.label)}</p>
            <p className="mt-2 tnum text-2xl font-bold leading-none">{s.value}</p>
          </div>
        ))}
      </div>

      {!loading && !error && jobs.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-primary" />
          <p className="mt-3 font-medium">{lang === "tr" ? "Henüz ilanınız yok" : "No roles yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {lang === "tr" ? "“İlan aç” ile ilk ilanınızı ekleyin; kariyer sayfanızda yayınlanır." : "Use “Post a role” to add your first one; it goes live on your careers page."}
          </p>
        </div>
      )}

      {/* Job cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {jobs.map((j) => {
          const st = JOB_STATUS[j.status];
          const applicants = applicantCount(candidates, j.id);
          const top = candidates.filter((c) => c.jobId === j.id && !c.rejectedAt).sort((a, b) => b.score - a.score).slice(0, 4);
          return (
            <div key={j.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-pop">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Briefcase className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-[16px] font-semibold tracking-tight">{j.title}</h3>
                    <select
                      value={j.status}
                      onChange={(e) => setJobStatus(j.id, e.target.value as Job["status"])}
                      aria-label={lang === "tr" ? "İlan durumu" : "Role status"}
                      className={cn("shrink-0 cursor-pointer rounded-full border-0 px-2 py-0.5 text-[11px] font-semibold capitalize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", st.tone)}
                    >
                      {Object.entries(JOB_STATUS).map(([key, s]) => (
                        <option key={key} value={key}>
                          {lang === "tr" ? s.tr : s.en}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {j.sample && <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">{lang === "tr" ? "örnek" : "sample"}</span>}
                    <span>{t(j.dept)}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {t(j.location)}</span>
                    <span>{t(j.type)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="tnum">{applicants}</span> {lang === "tr" ? "başvuru" : "applicants"}
                </span>
                <span className="text-[11.5px] text-muted-foreground">
                  {lang === "tr" ? "Açıldı" : "Opened"} {formatDate(j.openedAt, { day: "2-digit", month: "short" }, lang)}
                </span>
              </div>

              {/* Criteria the AI matches CVs against */}
              <div className="mt-3 rounded-xl border border-dashed border-border px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="label-mono text-muted-foreground">{lang === "tr" ? "Kriterler" : "Criteria"}</p>
                  <button
                    onClick={() => openDialog({ type: "editJob", jobId: j.id })}
                    className="cursor-pointer text-[12px] font-medium text-primary hover:underline"
                  >
                    {j.requirements ? (lang === "tr" ? "Düzenle" : "Edit") : lang === "tr" ? "Ekle" : "Add"}
                  </button>
                </div>
                <p className="mt-1 line-clamp-3 text-[12.5px] leading-relaxed text-foreground/80">
                  {j.requirements || (
                    <span className="text-muted-foreground">
                      {lang === "tr" ? "Kriter yok. AI eşleştirmesi için aranan nitelikleri ekleyin." : "No criteria yet. Add what you're looking for so the AI can match CVs."}
                    </span>
                  )}
                </p>
              </div>

              {/* Top matches for this role */}
              {top.length > 0 && (
                <div className="mt-3">
                  <p className="label-mono mb-2 text-muted-foreground">{lang === "tr" ? "En iyi eşleşmeler" : "Top matches"}</p>
                  <div className="space-y-1.5">
                    {top.map((c) => (
                      <div key={c.id} className="flex items-center gap-2.5">
                        <Avatar name={c.name} size={26} />
                        <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{c.name}</span>
                        <ScoreBadge score={c.score} pending={isUnscored(c)} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Link href={`/candidates?job=${j.id}`} className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                {lang === "tr" ? "Adayları gör" : "View candidates"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
