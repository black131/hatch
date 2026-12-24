import "server-only";
import { randomUUID } from "node:crypto";
import { emailMark, recordDelete, recordList, recordRead, recordSummaries, recordWrite, type CvStore } from "@/lib/cv-store";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Row } from "@/lib/people/store";

/**
 * Candidate and interview records of a company that keeps all applicant data on its
 * own server (entegrasyon/cv-depo). Same shapes as the Supabase tables; nothing is
 * stored here. lib/people/store.ts picks this side by account.
 */

const CANDIDATE = {
  job_id: null, name: "", email: "", phone: "", linkedin: "", role: "", stage: "applied", score: 0, source: "inbound", location: "", experience: "",
  summary: { tr: "", en: "" }, skills: [], notes: [], resume_path: null, resume_name: null, ai_status: "none", ai_scored_at: null, ai_matches: [], consent_at: null, rejected_at: null,
};
const INTERVIEW = { job_id: null, duration_min: 45, mode: "online", location: "", interviewer: "", notes: "" };

/** Jobs live in Supabase, so a deleted one must be forgotten here by hand (the tables do it themselves). */
async function dropDeadJobs(owner: string, rows: Row[]) {
  const { data, error } = await createAdminClient().from("jobs").select("id").eq("owner_id", owner);
  if (error) throw error;
  const jobs = new Set(data.map((j) => j.id));
  return rows.map((r) => (r.job_id && !jobs.has(r.job_id as string) ? { ...r, job_id: null } : r));
}

export async function listAll(store: CvStore) {
  const [people, meetings] = await Promise.all([recordList(store, "aday"), recordList(store, "mulakat")]);
  // Show what can be read; the clean-up job refuses to run while anything can't.
  if (people.bozuk + meetings.bozuk) console.error(`[company-server] ${people.bozuk + meetings.bozuk} record(s) could not be opened`);
  const candidates = (await dropDeadJobs(store.owner, people.rows)).sort((a, b) => Number(b.score) - Number(a.score) || a.id.localeCompare(b.id));
  const interviews = (await dropDeadJobs(store.owner, meetings.rows)).sort((a, b) => Date.parse(a.starts_at as string) - Date.parse(b.starts_at as string));
  return { candidates, interviews };
}

export async function getMany(store: CvStore, ids: string[]) {
  const rows: Row[] = [];
  for (let i = 0; i < ids.length; i += 10) {
    for (const r of await Promise.all(ids.slice(i, i + 10).map((id) => recordRead(store, "aday", id)))) if (r) rows.push(r.row);
  }
  return dropDeadJobs(store.owner, rows);
}

export const getCandidate = async (store: CvStore, id: string) => (await getMany(store, [id]))[0] ?? null;

async function insert(store: CvStore, kind: "aday" | "mulakat", fields: Record<string, unknown>) {
  const row = { ...fields, id: (fields.id as string | undefined) ?? randomUUID(), owner_id: store.owner, created_at: new Date().toISOString() } as Row;
  // Same code as the database's "already exists".
  if (!(await recordWrite(store, kind, row, null))) throw Object.assign(new Error("record exists"), { code: "23505" });
  return row;
}
export const insertCandidate = (store: CvStore, fields: Record<string, unknown>) => {
  const now = new Date().toISOString();
  return insert(store, "aday", { ...CANDIDATE, applied_at: now, updated_at: now, ...fields });
};
export const insertInterview = (store: CvStore, fields: Record<string, unknown>) => insert(store, "mulakat", { ...INTERVIEW, ...fields });

/** Null when there is no such candidate. Retries when someone else changed the record in between. */
export async function updateCandidate(store: CvStore, id: string, patch: Record<string, unknown>) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const now = await recordRead(store, "aday", id);
    if (!now) return null;
    const row = { ...now.row, ...patch, id, updated_at: new Date().toISOString() } as Row;
    if (await recordWrite(store, "aday", row, now.version)) return row;
  }
  throw new Error("candidate kept changing");
}

/** Their interviews go with them, on the company's server and in one step. */
export async function deleteCandidates(store: CvStore, ids: string[]) {
  for (const id of ids) await recordDelete(store, "aday", id);
}

export async function renameRole(store: CvStore, jobId: string, title: string) {
  for (const s of await recordSummaries(store)) if (s.job_id === jobId) await updateCandidate(store, s.id, { role: title });
}

export const interviewsOf = async (store: CvStore, candidateId: string) => (await recordList(store, "mulakat")).rows.filter((r) => r.candidate_id === candidateId);

export async function deleteInterview(store: CvStore, id: string) {
  const found = await recordRead(store, "mulakat", id);
  if (!found) return null;
  await recordDelete(store, "mulakat", id);
  return { candidate_id: found.row.candidate_id as string };
}

/* These need no personal data, so none is fetched: the company's server answers with ids, dates and a keyed mark of the address. */

export async function recentApplications(store: CvStore) {
  return (await recordSummaries(store))
    .filter((s) => s.consent_at)
    .sort((a, b) => b.consent_at!.localeCompare(a.consent_at!))
    .slice(0, 50)
    .map((s) => ({ id: s.id, ai_status: s.ai_status }));
}

export async function applicationCounts(store: CvStore, jobId: string, email: string, since: string) {
  const all = await recordSummaries(store), mark = emailMark(store, email);
  return { received: all.filter((s) => s.consent_at && s.consent_at >= since).length, same: all.filter((s) => s.job_id === jobId && s.eposta_izi === mark).length };
}

export const resumeInUse = async (store: CvStore, path: string) => (await recordSummaries(store)).some((s) => s.resume_path === path);
