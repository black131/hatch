"use client";

import { useCallback, useEffect, useState } from "react";
import type { L } from "@/lib/i18n/config";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import {
  candidates as demoCandidates,
  jobs as demoJobs,
  kpis as demoKpis,
  funnel as demoFunnel,
  sourceBreakdown as demoSources,
  STAGES,
  SOURCE_META,
  type Candidate,
  type DKpi,
  type Job,
  type Stage,
} from "@/lib/demo/data";

/**
 * The signed-in user's workspace (jobs + candidates). Reads from Supabase when
 * it's connected — seeding a sample workspace on first visit — and falls back
 * to lib/demo/data.ts in demo mode, so pages don't care which one they get.
 */

interface JobRow {
  id: string;
  title: string;
  dept: L;
  location: L;
  type: L;
  status: Job["status"];
  opened_at: string;
}

interface CandidateRow {
  id: string;
  job_id: string | null;
  name: string;
  email: string;
  role: string;
  stage: Stage;
  score: number;
  source: Candidate["source"];
  applied_at: string;
  location: string;
  experience: string;
  summary: L;
  skills: Candidate["skills"];
  notes: NonNullable<Candidate["notes"]>;
}

const toJob = (r: JobRow): Job => ({
  id: r.id,
  title: r.title,
  dept: r.dept,
  location: r.location,
  type: r.type,
  status: r.status,
  openedAt: r.opened_at,
});

const toCandidate = (r: CandidateRow): Candidate => ({
  id: r.id,
  name: r.name,
  email: r.email,
  role: r.role,
  jobId: r.job_id ?? "",
  stage: r.stage,
  score: r.score,
  source: r.source,
  appliedAt: r.applied_at,
  location: r.location,
  experience: r.experience,
  summary: r.summary,
  skills: r.skills ?? [],
  notes: r.notes ?? [],
});

async function fetchWorkspace() {
  const supabase = createClient();
  const load = () =>
    Promise.all([
      supabase.from("jobs").select("*").order("opened_at", { ascending: false }),
      supabase.from("candidates").select("*").order("score", { ascending: false }),
    ]);

  let [jobsRes, candRes] = await load();
  if (jobsRes.error) throw jobsRes.error;
  if (candRes.error) throw candRes.error;

  if (jobsRes.data.length === 0 && candRes.data.length === 0) {
    const { data: seeded, error } = await supabase.rpc("seed_demo_workspace");
    if (error) throw error;
    if (seeded) {
      [jobsRes, candRes] = await load();
      if (jobsRes.error) throw jobsRes.error;
      if (candRes.error) throw candRes.error;
    }
  }

  return {
    jobs: (jobsRes.data as JobRow[]).map(toJob),
    candidates: (candRes.data as CandidateRow[]).map(toCandidate),
  };
}

export function useWorkspace() {
  const [jobs, setJobs] = useState<Job[]>(isSupabaseConfigured ? [] : demoJobs);
  const [candidates, setCandidates] = useState<Candidate[]>(isSupabaseConfigured ? [] : demoCandidates);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    fetchWorkspace()
      .then((ws) => {
        if (cancelled) return;
        setJobs(ws.jobs);
        setCandidates(ws.candidates);
      })
      .catch((e: { message?: string }) => {
        if (!cancelled) setError(e?.message ?? "Unknown error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Move a candidate to a stage — optimistic, persisted when live. */
  const setStage = useCallback((id: string, stage: Stage) => {
    let previous: Stage | undefined;
    setCandidates((rows) =>
      rows.map((c) => {
        if (c.id !== id) return c;
        previous = c.stage;
        return { ...c, stage };
      }),
    );
    if (!isSupabaseConfigured) return;
    createClient()
      .from("candidates")
      .update({ stage })
      .eq("id", id)
      .then(({ error }) => {
        if (!error || !previous) return;
        const revertTo = previous;
        setCandidates((rows) => rows.map((c) => (c.id === id ? { ...c, stage: revertTo } : c)));
        setError(error.message);
      });
  }, []);

  return { jobs, candidates, loading, error, live: isSupabaseConfigured, setStage };
}

/* ── Derived dashboard numbers ─────────────────────────────────────────────── */

export function applicantCount(candidates: Candidate[], jobId: string) {
  return candidates.filter((c) => c.jobId === jobId).length;
}

/** KPI row — computed from real rows when live, demo numbers otherwise. */
export function workspaceKpis(candidates: Candidate[], jobs: Job[], live: boolean): DKpi[] {
  if (!live) return demoKpis;
  const avg = candidates.length ? Math.round(candidates.reduce((s, c) => s + c.score, 0) / candidates.length) : 0;
  return [
    { label: { tr: "Açık ilanlar", en: "Open roles" }, value: String(jobs.filter((j) => j.status === "open" || j.status === "interviewing").length), icon: "briefcase" },
    { label: { tr: "Adaylar", en: "Candidates" }, value: String(candidates.length), icon: "users" },
    { label: { tr: "Mülakat aşamasında", en: "In interview" }, value: String(candidates.filter((c) => c.stage === "interview").length), icon: "calendar-check" },
    { label: { tr: "Ort. AI skoru", en: "Avg AI score" }, value: String(avg), icon: "sparkles" },
  ];
}

/** Funnel: how many candidates reached each stage (or beyond). */
export function workspaceFunnel(candidates: Candidate[], live: boolean): { stage: Stage; value: number }[] {
  if (!live) return demoFunnel;
  return STAGES.map((stage, i) => ({
    stage,
    value: candidates.filter((c) => STAGES.indexOf(c.stage) >= i).length,
  }));
}

export function workspaceSources(candidates: Candidate[], live: boolean): { source: keyof typeof SOURCE_META; value: number }[] {
  if (!live) return demoSources;
  return Object.keys(SOURCE_META)
    .map((source) => ({ source, value: candidates.filter((c) => c.source === source).length }))
    .sort((a, b) => b.value - a.value);
}
