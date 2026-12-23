"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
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
 * The signed-in user's workspace (jobs + candidates), shared by every page in
 * the app shell through <WorkspaceProvider>. Reads and writes Supabase when
 * it's connected — seeding a sample workspace on first visit — and keeps the
 * same API on top of lib/demo/data.ts in demo mode.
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

/** Free text typed by the user is stored the same in both languages. */
const both = (text: string): L => ({ tr: text, en: text });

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

export interface WorkspaceUser {
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface NewJobInput {
  title: string;
  dept: string;
  location: string;
  type: string;
  status: Job["status"];
}

export interface NewCandidateInput {
  name: string;
  email: string;
  jobId: string;
  source: Candidate["source"];
  location: string;
  experience: string;
  score: number;
  summary: string;
}

type Dialog = "job" | "candidate" | null;

interface WorkspaceValue {
  jobs: Job[];
  candidates: Candidate[];
  loading: boolean;
  error: string | null;
  live: boolean;
  user: WorkspaceUser | null;
  setStage: (id: string, stage: Stage) => void;
  setJobStatus: (id: string, status: Job["status"]) => void;
  addJob: (input: NewJobInput) => Promise<Job>;
  addCandidate: (input: NewCandidateInput) => Promise<Candidate>;
  addNote: (candidateId: string, text: string) => Promise<void>;
  deleteCandidate: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
  dialog: Dialog;
  openDialog: (d: Exclude<Dialog, null>) => void;
  closeDialog: () => void;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

const DEMO_USER: WorkspaceUser = { name: "Alex Jordan", email: "demo@demo.app" };

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>(isSupabaseConfigured ? [] : demoJobs);
  const [candidates, setCandidates] = useState<Candidate[]>(isSupabaseConfigured ? [] : demoCandidates);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<WorkspaceUser | null>(isSupabaseConfigured ? null : DEMO_USER);
  const [dialog, setDialog] = useState<Dialog>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;

    createClient()
      .auth.getUser()
      .then(({ data }) => {
        const u = data.user;
        if (cancelled || !u) return;
        const meta = u.user_metadata ?? {};
        setUser({
          name: meta.full_name || meta.name || u.email?.split("@")[0] || "",
          email: u.email ?? "",
          avatarUrl: meta.avatar_url || meta.picture,
        });
      });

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

  /** Move a candidate to a stage — optimistic, reverted if the write fails. */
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

  const setJobStatus = useCallback((id: string, status: Job["status"]) => {
    let previous: Job["status"] | undefined;
    setJobs((rows) =>
      rows.map((j) => {
        if (j.id !== id) return j;
        previous = j.status;
        return { ...j, status };
      }),
    );
    if (!isSupabaseConfigured) return;
    createClient()
      .from("jobs")
      .update({ status })
      .eq("id", id)
      .then(({ error }) => {
        if (!error || !previous) return;
        const revertTo = previous;
        setJobs((rows) => rows.map((j) => (j.id === id ? { ...j, status: revertTo } : j)));
        setError(error.message);
      });
  }, []);

  const addJob = useCallback(async (input: NewJobInput) => {
    const fields = {
      title: input.title.trim(),
      dept: both(input.dept.trim()),
      location: both(input.location.trim()),
      type: both(input.type.trim()),
      status: input.status,
    };
    let job: Job;
    if (isSupabaseConfigured) {
      const { data, error } = await createClient().from("jobs").insert(fields).select().single();
      if (error) throw error;
      job = toJob(data as JobRow);
    } else {
      job = { id: `job-${Date.now()}`, ...fields, openedAt: new Date().toISOString() };
    }
    setJobs((rows) => [job, ...rows]);
    return job;
  }, []);

  const addCandidate = useCallback(
    async (input: NewCandidateInput) => {
      const job = jobs.find((j) => j.id === input.jobId);
      const fields = {
        job_id: input.jobId || null,
        name: input.name.trim(),
        email: input.email.trim(),
        role: job?.title ?? "",
        stage: "applied" as Stage,
        score: Math.max(0, Math.min(100, Math.round(input.score))),
        source: input.source,
        location: input.location.trim(),
        experience: input.experience.trim(),
        summary: both(input.summary.trim()),
      };
      let candidate: Candidate;
      if (isSupabaseConfigured) {
        const { data, error } = await createClient().from("candidates").insert(fields).select().single();
        if (error) throw error;
        candidate = toCandidate(data as CandidateRow);
      } else {
        candidate = toCandidate({
          ...fields,
          id: `cand-${Date.now()}`,
          applied_at: new Date().toISOString(),
          skills: [],
          notes: [],
        });
      }
      setCandidates((rows) => [candidate, ...rows]);
      return candidate;
    },
    [jobs],
  );

  const addNote = useCallback(
    async (candidateId: string, text: string) => {
      const current = candidates.find((c) => c.id === candidateId);
      if (!current) return;
      const note = { who: user?.name || user?.email || "—", at: new Date().toISOString(), text: both(text.trim()) };
      const notes = [...(current.notes ?? []), note];
      if (isSupabaseConfigured) {
        const { error } = await createClient().from("candidates").update({ notes }).eq("id", candidateId);
        if (error) throw error;
      }
      setCandidates((rows) => rows.map((c) => (c.id === candidateId ? { ...c, notes } : c)));
    },
    [candidates, user],
  );

  const deleteCandidate = useCallback(async (id: string) => {
    if (isSupabaseConfigured) {
      const { error } = await createClient().from("candidates").delete().eq("id", id);
      if (error) throw error;
    }
    setCandidates((rows) => rows.filter((c) => c.id !== id));
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await createClient().auth.signOut();
  }, []);

  const value = useMemo<WorkspaceValue>(
    () => ({
      jobs,
      candidates,
      loading,
      error,
      live: isSupabaseConfigured,
      user,
      setStage,
      setJobStatus,
      addJob,
      addCandidate,
      addNote,
      deleteCandidate,
      signOut,
      dialog,
      openDialog: setDialog,
      closeDialog: () => setDialog(null),
    }),
    [jobs, candidates, loading, error, user, setStage, setJobStatus, addJob, addCandidate, addNote, deleteCandidate, signOut, dialog],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside <WorkspaceProvider>");
  return ctx;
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
    { label: { tr: "Ort. skor", en: "Avg score" }, value: String(avg), icon: "sparkles" },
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
