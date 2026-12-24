"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { L } from "@/lib/i18n/config";
import { isUnscored } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { webUrl } from "@/lib/links";
import {
  candidates as demoCandidates,
  jobs as demoJobs,
  kpis as demoKpis,
  funnel as demoFunnel,
  sourceBreakdown as demoSources,
  STAGES,
  SOURCE_META,
  type AiMatch,
  type Candidate,
  type DKpi,
  type Job,
  type Stage,
} from "@/lib/demo/data";

/**
 * The signed-in user's workspace (jobs, candidates, interviews), shared by
 * every page in the app shell through <WorkspaceProvider>. Reads and writes
 * Supabase when it's connected — seeding a sample workspace on first visit —
 * and keeps the same API on top of lib/demo/data.ts in demo mode. CV files
 * live in the private "resumes" bucket under <user id>/…; AI screening runs in
 * the /api/candidates route handlers.
 */

interface JobRow {
  id: string;
  title: string;
  dept: L;
  location: L;
  type: L;
  status: Job["status"];
  opened_at: string;
  requirements: string | null;
  description?: string | null;
  created_at?: string;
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
  resume_path?: string | null;
  resume_name?: string | null;
  phone?: string | null;
  linkedin?: string | null;
  consent_at?: string | null;
  rejected_at?: string | null;
  ai_status?: Candidate["aiStatus"];
  ai_matches?: AiMatch[];
  created_at?: string;
}

export interface Interview {
  id: string;
  candidateId: string;
  jobId: string | null;
  startsAt: string;
  durationMin: number;
  mode: "online" | "onsite" | "phone";
  location: string;
  interviewer: string;
  notes: string;
}

interface InterviewRow {
  id: string;
  candidate_id: string;
  job_id: string | null;
  starts_at: string;
  duration_min: number;
  mode: Interview["mode"];
  location: string;
  interviewer: string;
  notes: string;
}

const toJob = (r: JobRow): Job => ({
  id: r.id,
  title: r.title,
  dept: r.dept,
  location: r.location,
  type: r.type,
  status: r.status,
  openedAt: r.opened_at,
  requirements: r.requirements ?? "",
  description: r.description ?? "",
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
  resumePath: r.resume_path ?? null,
  resumeName: r.resume_name ?? null,
  phone: r.phone ?? "",
  linkedin: r.linkedin ?? "",
  consentAt: r.consent_at ?? null,
  rejectedAt: r.rejected_at ?? null,
  aiStatus: r.ai_status ?? "none",
  aiMatches: r.ai_matches ?? [],
});

const toInterview = (r: InterviewRow): Interview => ({
  id: r.id,
  candidateId: r.candidate_id,
  jobId: r.job_id,
  startsAt: r.starts_at,
  durationMin: r.duration_min,
  mode: r.mode,
  location: r.location,
  interviewer: r.interviewer,
  notes: r.notes,
});

/** Free text typed by the user is stored the same in both languages. */
const both = (text: string): L => ({ tr: text, en: text });

/** Short content fingerprint, kept in the CV's storage path to recognise the same file later. */
async function fileHash(file: File) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Storage-safe file name: ASCII letters, digits, dot, dash, underscore. */
const safeName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "_")
    .replace(/_+/g, "_")
    .slice(-120);

/** Supabase returns at most 1000 rows per request; read every page so nothing is silently cut off. */
async function fetchAllCandidates(supabase: ReturnType<typeof createClient>) {
  const size = 1000;
  const rows: CandidateRow[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase
      .from("candidates")
      .select("*")
      .order("score", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + size - 1);
    if (error) return { data: null, error } as const;
    rows.push(...(data as CandidateRow[]));
    if (data.length < size) return { data: rows, error: null } as const;
  }
}

async function fetchWorkspace() {
  const supabase = createClient();
  const load = () =>
    Promise.all([
      supabase.from("workspace_seeds").select("seeded_at").maybeSingle(),
      supabase.from("jobs").select("*").order("opened_at", { ascending: false }),
      fetchAllCandidates(supabase),
      supabase.from("interviews").select("*").order("starts_at", { ascending: true }),
    ]);

  let [seedRes, jobsRes, candRes, intRes] = await load();
  if (jobsRes.error) throw jobsRes.error;
  if (candRes.error) throw candRes.error;
  if (intRes.error) throw intRes.error;

  if (jobsRes.data.length === 0 && candRes.data.length === 0) {
    const { data: seeded, error } = await supabase.rpc("seed_demo_workspace");
    if (error) throw error;
    if (seeded) {
      [seedRes, jobsRes, candRes, intRes] = await load();
      if (jobsRes.error) throw jobsRes.error;
      if (candRes.error) throw candRes.error;
      if (intRes.error) throw intRes.error;
    }
  }

  // Everything seeded shares the marker's exact timestamp (one transaction).
  const stamp = seedRes.data?.seeded_at as string | undefined;
  const isSample = (r: { created_at?: string }) => Boolean(stamp) && r.created_at === stamp;
  return {
    jobs: (jobsRes.data as JobRow[]).map((r) => ({ ...toJob(r), sample: isSample(r) })),
    candidates: (candRes.data as CandidateRow[]).map((r) => ({ ...toCandidate(r), sample: isSample(r) })),
    interviews: (intRes.data as InterviewRow[]).map(toInterview),
  };
}

/** Turn an API error body into a short message for the UI. */
async function apiError(res: Response, lang: "tr" | "en") {
  const body = (await res.json().catch(() => ({}))) as { error?: string; detail?: string };
  const tr = lang === "tr";
  switch (body.error) {
    case "ai_not_configured":
      return tr ? "AI bağlı değil (Gemini API anahtarı eksik)." : "AI isn't connected (missing Gemini API key).";
    case "ai_auth":
      return tr ? "Gemini API anahtarı geçersiz." : "The Gemini API key is invalid.";
    case "ai_rate_limited":
      return tr ? "AI şu an yoğun, biraz sonra tekrar deneyin." : "AI is busy, try again shortly.";
    case "ai_daily_limit":
      return tr ? "Bugünlük yapay zekâ puanlama sınırına ulaşıldı. Yarın tekrar deneyin." : "Today's AI screening limit was reached. Try again tomorrow.";
    case "ai_cooldown":
      return tr ? "Bu CV az önce puanlandı. Birkaç dakika sonra tekrar deneyin." : "This CV was just scored. Try again in a few minutes.";
    case "ai_refused":
      return tr ? "AI bu dosyayı değerlendiremedi." : "AI couldn't assess this file.";
    case "duplicate_candidate":
      return tr ? `${body.detail ?? "Bu aday"} bu ilanda zaten kayıtlı. Yeni CV'yi aday detayından yükleyin.` : `${body.detail ?? "This candidate"} is already in this role. Upload the new CV from their details.`;
    case "candidate_rejected":
      return tr ? "Bu aday reddedilmiş. E-posta göndermek için önce reddi geri alın." : "This candidate was rejected. Undo that before emailing them.";
    case "interview_past":
      return tr ? "Bu görüşmenin saati geçti, davet gönderilemez." : "This interview's time has passed, so no invite can be sent.";
    case "already_invited":
      return tr ? "Bu görüşme için davet zaten gönderilmiş." : "An invite for this interview was already sent.";
    case "no_open_roles":
      return tr ? "Eşleştirme için açık bir ilan yok." : "There are no open roles to match against.";
    case "unsupported_file":
      return tr ? "Yalnızca PDF ve DOCX desteklenir." : "Only PDF and DOCX are supported.";
    case "empty_resume":
      return tr ? "Dosyada okunabilir metin yok." : "The file has no readable text.";
    case "mail_not_configured":
      return tr ? "E-posta gönderimi henüz bağlı değil (SMTP ayarı eksik)." : "Email sending isn't connected yet (SMTP settings missing).";
    case "no_email":
      return tr ? "Bu adayın geçerli bir e-posta adresi yok." : "This candidate has no valid email address.";
    case "already_rejected":
      return tr ? "Bu adaya ret e-postası zaten gönderilmiş." : "A rejection email was already sent to this candidate.";
    case "already_accepted":
      return tr ? "Bu adaya kabul e-postası zaten gönderilmiş." : "An acceptance email was already sent to this candidate.";
    case "interview_pending":
      return tr ? "Kabul ve ret e-postası ancak mülakat bittikten sonra gönderilebilir." : "Accept and reject emails can only be sent after the interview.";
    case "mail_daily_limit":
      return tr ? "Bugünlük e-posta gönderme sınırına ulaşıldı. Yarın tekrar deneyin." : "Today's email limit was reached. Try again tomorrow.";
    case "server_error":
      return tr ? "Sunucuda bir sorun oluştu. Biraz sonra tekrar deneyin." : "Something went wrong on the server. Try again shortly.";
    case "mail_failed":
      return tr ? `E-posta gönderilemedi: ${body.detail ?? ""}` : `Couldn't send the email: ${body.detail ?? ""}`;
    case "no_resume":
      return tr ? "Bu adayın CV'si yok." : "This candidate has no CV.";
    default:
      return body.detail || body.error || (tr ? "Bir şeyler ters gitti." : "Something went wrong.");
  }
}

/** The public careers page profile (one per account). */
export interface CompanyProfile {
  slug: string;
  name: string;
  about: string;
  website: string;
}

export interface WorkspaceUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

/** Invites and cancellations belong to an interview; the outcome is sent after it. */
export type CandidateEmail = { kind: "invite"; interviewId: string; extra?: string } | { kind: "cancel"; interviewId: string } | { kind: "hire" | "reject"; extra?: string };

export interface NewJobInput {
  title: string;
  dept: string;
  location: string;
  type: string;
  status: Job["status"];
  requirements: string;
  description: string;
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

export interface JobText {
  title: string;
  dept: string;
  location: string;
  description: string;
  requirements: string;
}

export interface NewInterviewInput {
  candidateId: string;
  startsAt: string;
  durationMin: number;
  mode: Interview["mode"];
  location: string;
  interviewer: string;
  notes: string;
}

export type Dialog =
  | { type: "job" }
  | { type: "candidate" }
  | { type: "import" }
  | { type: "editJob"; jobId: string }
  | { type: "interview"; candidateId: string }
  | null;

interface WorkspaceValue {
  jobs: Job[];
  candidates: Candidate[];
  interviews: Interview[];
  loading: boolean;
  error: string | null;
  live: boolean;
  aiConfigured: boolean;
  user: WorkspaceUser | null;
  setStage: (id: string, stage: Stage) => void;
  setJobStatus: (id: string, status: Job["status"]) => void;
  updateJob: (id: string, text: JobText) => Promise<void>;
  company: CompanyProfile | null;
  saveCompany: (profile: CompanyProfile) => Promise<void>;
  addJob: (input: NewJobInput) => Promise<Job>;
  addCandidate: (input: NewCandidateInput) => Promise<Candidate>;
  addNote: (candidateId: string, text: string) => Promise<void>;
  deleteCandidate: (id: string) => Promise<void>;
  /** Reject (or undo it) without sending an email. */
  setRejected: (id: string, rejected: boolean) => Promise<void>;
  /** Delete the seeded example roles and candidates. */
  clearSamples: () => Promise<void>;
  uploadResume: (candidateId: string, file: File) => Promise<void>;
  downloadResume: (candidate: Candidate) => Promise<void>;
  importResume: (file: File, source: Candidate["source"]) => Promise<Candidate>;
  screenCandidate: (id: string) => Promise<Candidate>;
  emailCandidate: (id: string, input: CandidateEmail) => Promise<Candidate>;
  moveToJob: (candidateId: string, jobId: string) => Promise<void>;
  addInterview: (input: NewInterviewInput) => Promise<Interview>;
  deleteInterview: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
  dialog: Dialog;
  openDialog: (d: Exclude<Dialog, null>) => void;
  closeDialog: () => void;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

const DEMO_USER: WorkspaceUser = { id: "demo", name: "Alex Jordan", email: "demo@demo.app" };
const MAX_RESUME_BYTES = 10 * 1024 * 1024;
const RESUME_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function resumeContentType(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return RESUME_TYPES[ext] ?? null;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>(isSupabaseConfigured ? [] : demoJobs);
  const [candidates, setCandidates] = useState<Candidate[]>(isSupabaseConfigured ? [] : demoCandidates);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<WorkspaceUser | null>(isSupabaseConfigured ? null : DEMO_USER);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [company, setCompany] = useState<CompanyProfile | null>(null);

  const lang = (): "tr" | "en" => (typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "tr");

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
          id: u.id,
          name: meta.full_name || meta.name || u.email?.split("@")[0] || "",
          email: u.email ?? "",
          avatarUrl: meta.avatar_url || meta.picture,
        });
      });

    fetch("/api/ai/status")
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((s: { configured?: boolean }) => {
        if (!cancelled) setAiConfigured(Boolean(s.configured));
      })
      .catch(() => {});

    createClient()
      .from("company_profiles")
      .select("slug,name,about,website")
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setCompany(data as CompanyProfile);
      });

    fetchWorkspace()
      .then((ws) => {
        if (cancelled) return;
        setJobs(ws.jobs);
        setCandidates(ws.candidates);
        setInterviews(ws.interviews);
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

  const replaceCandidate = useCallback((row: CandidateRow) => {
    const next = toCandidate(row);
    setCandidates((rows) => (rows.some((c) => c.id === next.id) ? rows.map((c) => (c.id === next.id ? { ...next, sample: c.sample } : c)) : [next, ...rows]));
    return next;
  }, []);

  // Careers-page applications arrive, and get their AI score, while the app is
  // open. Check a short id/status list and fetch in full only the rows that changed.
  const known = useRef(candidates);
  useEffect(() => {
    known.current = candidates;
  }, [candidates]);
  useEffect(() => {
    if (!isSupabaseConfigured || loading) return;
    let running = false;
    let cancelled = false;
    const sync = async () => {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      try {
        const db = createClient();
        const { data } = await db
          .from("candidates")
          .select("id,ai_status")
          .not("consent_at", "is", null)
          .order("consent_at", { ascending: false })
          .limit(50);
        const changed = (data ?? [])
          .filter((r) => (known.current.find((c) => c.id === r.id)?.aiStatus ?? null) !== r.ai_status)
          .map((r) => r.id as string);
        if (changed.length === 0 || cancelled) return;
        const { data: rows } = await db.from("candidates").select("*").in("id", changed);
        if (!cancelled) (rows as CandidateRow[] | null)?.forEach(replaceCandidate);
      } catch {
        // Offline or a brief outage: the next tick tries again.
      } finally {
        running = false;
      }
    };
    const timer = setInterval(sync, 20_000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [loading, replaceCandidate]);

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

  const updateJob = useCallback(async (id: string, text: JobText) => {
    const old = jobs.find((j) => j.id === id);
    // Text in one language replaces both, but an untouched sample keeps its translation.
    const field = (value: string, was?: L) => (was && Object.values(was).includes(value.trim()) ? was : both(value.trim()));
    const patch = {
      title: text.title.trim(),
      dept: field(text.dept, old?.dept),
      location: field(text.location, old?.location),
      description: text.description.trim(),
      requirements: text.requirements.trim(),
    };
    const renamed = Boolean(old && old.title !== patch.title);
    if (isSupabaseConfigured) {
      const db = createClient();
      const { error } = await db.from("jobs").update(patch).eq("id", id);
      if (error) throw error;
      // Candidates carry the role's name; emails and invites print it.
      if (renamed) {
        const { error: roleError } = await db.from("candidates").update({ role: patch.title }).eq("job_id", id);
        if (roleError) throw roleError;
      }
    }
    setJobs((rows) => rows.map((j) => (j.id === id ? { ...j, ...patch } : j)));
    if (renamed) setCandidates((rows) => rows.map((c) => (c.jobId === id ? { ...c, role: patch.title } : c)));
  }, [jobs]);

  const saveCompany = useCallback(async (profile: CompanyProfile) => {
    const clean = {
      slug: profile.slug.trim().toLowerCase(),
      name: profile.name.trim(),
      about: profile.about.trim(),
      website: webUrl(profile.website),
    };
    if (profile.website.trim() && !clean.website) throw new Error(lang() === "tr" ? "Web sitesi adresi geçerli değil. Örnek: sirketiniz.com" : "That website address isn't valid. Example: yourcompany.com");
    if (isSupabaseConfigured) {
      const { error } = await createClient().from("company_profiles").upsert(clean, { onConflict: "owner_id" });
      if (error) {
        if (error.code === "23505") throw new Error(lang() === "tr" ? "Bu adres başka bir şirket tarafından kullanılıyor." : "This address is already taken.");
        if (error.code === "23514") throw new Error(lang() === "tr" ? "Adres 3–40 karakter olmalı; yalnızca küçük harf, rakam ve tire içermeli." : "The address must be 3–40 lowercase letters, digits or dashes.");
        throw error;
      }
    }
    setCompany(clean);
  }, []);

  const addJob = useCallback(async (input: NewJobInput) => {
    const fields = {
      title: input.title.trim(),
      dept: both(input.dept.trim()),
      location: both(input.location.trim()),
      type: both(input.type.trim()),
      status: input.status,
      requirements: input.requirements.trim(),
      description: input.description.trim(),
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
      if (isSupabaseConfigured) {
        const { data, error } = await createClient().from("candidates").insert(fields).select().single();
        if (error) throw error;
        return replaceCandidate(data as CandidateRow);
      }
      return replaceCandidate({ ...fields, id: `cand-${Date.now()}`, applied_at: new Date().toISOString(), skills: [], notes: [] });
    },
    [jobs, replaceCandidate],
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

  const deleteCandidate = useCallback(
    async (id: string) => {
      const current = candidates.find((c) => c.id === id);
      if (isSupabaseConfigured) {
        const supabase = createClient();
        // CV first: if this fails the candidate stays listed and can be retried, so no CV is left behind unseen.
        if (current?.resumePath) {
          const { error: fileError } = await supabase.storage.from("resumes").remove([current.resumePath]);
          if (fileError) throw fileError;
        }
        const { error } = await supabase.from("candidates").delete().eq("id", id);
        if (error) throw error;
      }
      setCandidates((rows) => rows.filter((c) => c.id !== id));
      setInterviews((rows) => rows.filter((i) => i.candidateId !== id));
    },
    [candidates],
  );

  const setRejected = useCallback(async (id: string, rejected: boolean) => {
    const rejectedAt = rejected ? new Date().toISOString() : null;
    if (isSupabaseConfigured) {
      const { error } = await createClient().from("candidates").update({ rejected_at: rejectedAt }).eq("id", id);
      if (error) throw error;
    }
    setCandidates((rows) => rows.map((c) => (c.id === id ? { ...c, rejectedAt } : c)));
  }, []);

  const clearSamples = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const supabase = createClient();
    const people = candidates.filter((c) => c.sample);
    const roles = jobs.filter((j) => j.sample).map((j) => j.id);
    const ids = people.map((c) => c.id);
    const files = people.flatMap((c) => (c.resumePath ? [c.resumePath] : []));
    if (files.length) {
      const { error } = await supabase.storage.from("resumes").remove(files);
      if (error) throw error;
    }
    if (ids.length) {
      const { error } = await supabase.from("candidates").delete().in("id", ids);
      if (error) throw error;
      setCandidates((rows) => rows.filter((c) => !ids.includes(c.id)));
      setInterviews((rows) => rows.filter((i) => !ids.includes(i.candidateId)));
    }
    if (roles.length) {
      // Real candidates filed under a sample role stay; the database only clears their role link.
      const { error } = await supabase.from("jobs").delete().in("id", roles);
      if (error) throw error;
      setJobs((rows) => rows.filter((j) => !roles.includes(j.id)));
      setCandidates((rows) => rows.map((c) => (roles.includes(c.jobId) ? { ...c, jobId: "" } : c)));
    }
  }, [candidates, jobs]);

  /** Upload into <uid>/<folder>/… and return the storage path. */
  const putResume = useCallback(
    async (file: File, folder: string) => {
      const tr = lang() === "tr";
      if (!isSupabaseConfigured || !user || user.id === "demo") throw new Error(tr ? "CV yüklemek için giriş yapın." : "Sign in to upload CVs.");
      const contentType = resumeContentType(file);
      if (!contentType) throw new Error(tr ? "Yalnızca PDF ve DOCX desteklenir." : "Only PDF and DOCX are supported.");
      if (file.size > MAX_RESUME_BYTES) throw new Error(tr ? "Dosya 10 MB'tan büyük olamaz." : "The file must be 10 MB or smaller.");
      const path = `${user.id}/${folder}/${await fileHash(file)}-${Date.now()}-${safeName(file.name)}`;
      const { error } = await createClient().storage.from("resumes").upload(path, file, { contentType, upsert: false });
      if (error) throw error;
      return path;
    },
    [user],
  );

  const uploadResume = useCallback(
    async (candidateId: string, file: File) => {
      const previous = candidates.find((c) => c.id === candidateId)?.resumePath;
      const path = await putResume(file, candidateId);
      const supabase = createClient();
      const { data, error } = await supabase
        .from("candidates")
        .update({ resume_path: path, resume_name: file.name.slice(0, 200) })
        .eq("id", candidateId)
        .select()
        .single();
      if (error) throw error;
      replaceCandidate(data as CandidateRow);
      if (previous && previous !== path) await supabase.storage.from("resumes").remove([previous]);
    },
    [candidates, putResume, replaceCandidate],
  );

  const downloadResume = useCallback(async (candidate: Candidate) => {
    if (!candidate.resumePath) return;
    const { data, error } = await createClient()
      .storage.from("resumes")
      .createSignedUrl(candidate.resumePath, 60, { download: candidate.resumeName || true });
    if (error || !data) throw error ?? new Error("download_failed");
    window.location.assign(data.signedUrl);
  }, []);

  const sendImport = useCallback(
    async (file: File, source: Candidate["source"]) => {
      const path = await putResume(file, "inbox");
      const res = await fetch("/api/candidates/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, fileName: file.name, source }),
      });
      if (!res.ok) {
        const message = await apiError(res, lang());
        await createClient().storage.from("resumes").remove([path]);
        throw new Error(message);
      }
      const { candidate } = (await res.json()) as { candidate: CandidateRow };
      return replaceCandidate(candidate);
    },
    [putResume, replaceCandidate],
  );

  const importing = useRef(new Set<string>());
  const importResume = useCallback(
    async (file: File, source: Candidate["source"]) => {
      // Same file already on a candidate, or twice in this batch: stop before it costs an AI request.
      const hash = await fileHash(file);
      const existing = known.current.find((c) => c.resumePath?.includes(`/${hash}-`));
      if (existing || importing.current.has(hash)) {
        const who = existing ? ` (${existing.name})` : "";
        throw new Error(lang() === "tr" ? `Bu CV zaten yüklenmiş${who}.` : `This CV was already imported${who}.`);
      }
      importing.current.add(hash);
      try {
        return await sendImport(file, source);
      } finally {
        importing.current.delete(hash);
      }
    },
    [sendImport],
  );

  const screenCandidate = useCallback(
    async (id: string) => {
      const res = await fetch(`/api/candidates/${id}/screen`, { method: "POST" });
      if (!res.ok) throw new Error(await apiError(res, lang()));
      const { candidate } = (await res.json()) as { candidate: CandidateRow };
      return replaceCandidate(candidate);
    },
    [replaceCandidate],
  );

  const emailCandidate = useCallback(
    async (id: string, input: CandidateEmail) => {
      const res = await fetch(`/api/candidates/${id}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, lang: lang() }),
      });
      if (!res.ok) throw new Error(await apiError(res, lang()));
      const { candidate } = (await res.json()) as { candidate: CandidateRow };
      return replaceCandidate(candidate);
    },
    [replaceCandidate],
  );

  /** Move a candidate to another role, carrying over the AI score for it. */
  const moveToJob = useCallback(
    async (candidateId: string, jobId: string) => {
      const current = candidates.find((c) => c.id === candidateId);
      const job = jobs.find((j) => j.id === jobId);
      if (!current || !job) return;
      const match = current.aiMatches?.find((m) => m.job_id === jobId);
      const patch = { job_id: jobId, role: job.title, ...(match ? { score: match.score } : {}) };
      if (isSupabaseConfigured) {
        const { error } = await createClient().from("candidates").update(patch).eq("id", candidateId);
        if (error) throw error;
      }
      setCandidates((rows) =>
        rows.map((c) => (c.id === candidateId ? { ...c, jobId, role: job.title, score: match?.score ?? c.score } : c)),
      );
    },
    [candidates, jobs],
  );

  const addInterview = useCallback(
    async (input: NewInterviewInput) => {
      const candidate = candidates.find((c) => c.id === input.candidateId);
      const fields = {
        candidate_id: input.candidateId,
        job_id: candidate?.jobId || null,
        starts_at: input.startsAt,
        duration_min: input.durationMin,
        mode: input.mode,
        location: input.location.trim(),
        interviewer: input.interviewer.trim(),
        notes: input.notes.trim(),
      };
      let interview: Interview;
      if (isSupabaseConfigured) {
        const { data, error } = await createClient().from("interviews").insert(fields).select().single();
        if (error) throw error;
        interview = toInterview(data as InterviewRow);
      } else {
        interview = toInterview({ ...fields, id: `int-${Date.now()}` });
      }
      setInterviews((rows) => [...rows, interview].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
      // Scheduling an interview moves an earlier-stage candidate into Interview.
      if (candidate && STAGES.indexOf(candidate.stage) < STAGES.indexOf("interview")) setStage(candidate.id, "interview");
      return interview;
    },
    [candidates, setStage],
  );

  const deleteInterview = useCallback(async (id: string) => {
    if (isSupabaseConfigured) {
      const { error } = await createClient().from("interviews").delete().eq("id", id);
      if (error) throw error;
    }
    setInterviews((rows) => rows.filter((i) => i.id !== id));
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await createClient().auth.signOut();
  }, []);

  const value = useMemo<WorkspaceValue>(
    () => ({
      jobs,
      candidates,
      interviews,
      loading,
      error,
      live: isSupabaseConfigured,
      aiConfigured,
      user,
      setStage,
      setJobStatus,
      updateJob,
      company,
      saveCompany,
      addJob,
      addCandidate,
      addNote,
      deleteCandidate,
      setRejected,
      clearSamples,
      uploadResume,
      downloadResume,
      importResume,
      screenCandidate,
      emailCandidate,
      moveToJob,
      addInterview,
      deleteInterview,
      signOut,
      dialog,
      openDialog: setDialog,
      closeDialog: () => setDialog(null),
    }),
    [
      jobs, candidates, interviews, loading, error, aiConfigured, user, setStage, setJobStatus, updateJob, company, saveCompany, addJob,
      addCandidate, addNote, deleteCandidate, setRejected, clearSamples, uploadResume, downloadResume, importResume, screenCandidate, emailCandidate, moveToJob,
      addInterview, deleteInterview, signOut, dialog,
    ],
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
export function workspaceKpis(candidates: Candidate[], jobs: Job[], live: boolean, interviews: Interview[] = []): DKpi[] {
  if (!live) return demoKpis;
  const scored = candidates.filter((c) => !isUnscored(c));
  const avg = scored.length ? Math.round(scored.reduce((s, c) => s + c.score, 0) / scored.length) : "—";
  const now = Date.now();
  const upcoming = interviews.filter((i) => new Date(i.startsAt).getTime() >= now).length;
  return [
    { label: { tr: "Açık ilanlar", en: "Open roles" }, value: String(jobs.filter((j) => j.status === "open" || j.status === "interviewing").length), icon: "briefcase" },
    { label: { tr: "Adaylar", en: "Candidates" }, value: String(candidates.length), icon: "users" },
    { label: { tr: "Yaklaşan mülakatlar", en: "Upcoming interviews" }, value: String(upcoming), icon: "calendar-check" },
    { label: { tr: "Ort. puan", en: "Avg score" }, value: String(avg), icon: "sparkles" },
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
