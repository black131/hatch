import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import * as company from "@/lib/people/company";
import { cvStoreFor, externalDownloadUrl, externalRemove, externalUploadUrl, isExternal } from "@/lib/cv-store";

/**
 * Every read and write of candidate data, so that each one is logged. The server's
 * key bypasses the row rules, so each function takes the account id and filters by it.
 * Accounts with their own server (lib/cv-store.ts) are read and written there instead.
 */

export type Row = Record<string, unknown> & { id: string };
export type Action = "list" | "create" | "apply" | "update" | "delete" | "cv_upload" | "cv_download" | "ai_screen" | "email" | "interview" | "expired";

/** Who did what to which record. Ids only: the log itself must not hold personal data. */
export async function log(ownerId: string, action: Action, candidateId?: string | null, actorId: string | null = ownerId) {
  const { error } = await createAdminClient().from("access_log").insert({ owner_id: ownerId, actor_id: actorId, action, candidate_id: candidateId ?? null });
  if (error) console.error(`[access-log] ${action} not recorded:`, error.message);
}

const PAGE = 1000;
export async function listAll(ownerId: string) {
  const own = cvStoreFor(ownerId);
  if (own) return company.listAll(own);
  const db = createAdminClient();
  const candidates: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from("candidates").select("*").eq("owner_id", ownerId).order("score", { ascending: false }).order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    candidates.push(...(data as Row[]));
    if (data.length < PAGE) break;
  }
  const interviews: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from("interviews").select("*").eq("owner_id", ownerId).order("starts_at").order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    interviews.push(...(data as Row[]));
    if (data.length < PAGE) break;
  }
  return { candidates, interviews };
}

/** Latest careers-page applications: id and AI state only, polled while the app is open. */
export async function recentApplications(ownerId: string) {
  const own = cvStoreFor(ownerId);
  if (own) return company.recentApplications(own);
  const { data, error } = await createAdminClient().from("candidates").select("id,ai_status").eq("owner_id", ownerId).not("consent_at", "is", null).order("consent_at", { ascending: false }).limit(50);
  if (error) throw error;
  return data;
}

export async function getMany(ownerId: string, ids: string[]) {
  const own = cvStoreFor(ownerId);
  if (own) return company.getMany(own, ids);
  const { data, error } = await createAdminClient().from("candidates").select("*").eq("owner_id", ownerId).in("id", ids);
  if (error) throw error;
  return data as Row[];
}

// The untyped client returns `any` rows; the company side matches that.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getCandidate(ownerId: string, id: string): Promise<any> {
  const own = cvStoreFor(ownerId);
  if (own) return company.getCandidate(own, id);
  const { data, error } = await createAdminClient().from("candidates").select("*").eq("owner_id", ownerId).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function insertCandidate(ownerId: string, fields: Record<string, unknown>) {
  const own = cvStoreFor(ownerId);
  if (own) return company.insertCandidate(own, fields);
  const { data, error } = await createAdminClient().from("candidates").insert({ ...fields, owner_id: ownerId }).select().single();
  if (error) throw error;
  return data;
}

/** Null when this account has no such candidate. */
export async function updateCandidate(ownerId: string, id: string, patch: Record<string, unknown>) {
  const own = cvStoreFor(ownerId);
  if (own) return company.updateCandidate(own, id, patch);
  const { data, error } = await createAdminClient().from("candidates").update(patch).eq("owner_id", ownerId).eq("id", id).select().maybeSingle();
  if (error) throw error;
  return data;
}

export async function deleteCandidates(ownerId: string, ids: string[]) {
  const rows = await getMany(ownerId, ids);
  // CVs first: if this fails the candidates stay listed and can be retried, so no CV is left behind unseen.
  await removeResumes(ownerId, rows.flatMap((r) => (r.resume_path ? [r.resume_path as string] : [])));
  const found = rows.map((r) => r.id);
  const own = cvStoreFor(ownerId);
  if (own) {
    await company.deleteCandidates(own, found);
    return found;
  }
  const { error } = await createAdminClient().from("candidates").delete().eq("owner_id", ownerId).in("id", found);
  if (error) throw error;
  return found;
}

/** Candidates carry their role's title as text; keep it in step when a job is renamed. */
export async function renameRole(ownerId: string, jobId: string, title: string) {
  const own = cvStoreFor(ownerId);
  if (own) return company.renameRole(own, jobId, title);
  const { error } = await createAdminClient().from("candidates").update({ role: title }).eq("owner_id", ownerId).eq("job_id", jobId);
  if (error) throw error;
}

/** Applications this company got since `since`, and how many of all are this address for this job. */
export async function applicationCounts(ownerId: string, jobId: string, email: string, since: string) {
  const own = cvStoreFor(ownerId);
  if (own) return company.applicationCounts(own, jobId, email, since);
  const count = () => createAdminClient().from("candidates").select("id", { count: "exact", head: true }).eq("owner_id", ownerId);
  const [received, same] = await Promise.all([count().gte("consent_at", since), count().eq("job_id", jobId).eq("email", email)]);
  if (received.error ?? same.error) throw received.error ?? same.error;
  return { received: received.count ?? 0, same: same.count ?? 0 };
}

export async function resumeInUse(ownerId: string, path: string) {
  const own = cvStoreFor(ownerId);
  if (own) return company.resumeInUse(own, path);
  const { count, error } = await createAdminClient().from("candidates").select("id", { count: "exact", head: true }).eq("owner_id", ownerId).eq("resume_path", path);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/* Interviews */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- as above
export async function interviewsOf(ownerId: string, candidateId: string): Promise<any[]> {
  const own = cvStoreFor(ownerId);
  if (own) return company.interviewsOf(own, candidateId);
  const { data, error } = await createAdminClient().from("interviews").select("*").eq("owner_id", ownerId).eq("candidate_id", candidateId);
  if (error) throw error;
  return data;
}

export async function insertInterview(ownerId: string, fields: Record<string, unknown>) {
  const own = cvStoreFor(ownerId);
  if (own) return company.insertInterview(own, fields);
  const { data, error } = await createAdminClient().from("interviews").insert({ ...fields, owner_id: ownerId }).select().single();
  if (error) throw error;
  return data;
}

export async function deleteInterview(ownerId: string, id: string) {
  const own = cvStoreFor(ownerId);
  if (own) return company.deleteInterview(own, id);
  const { data, error } = await createAdminClient().from("interviews").delete().eq("owner_id", ownerId).eq("id", id).select("candidate_id").maybeSingle();
  if (error) throw error;
  return data;
}

/* CV files: <account id>/<candidate id or "inbox">/<hash>-<time>.<ext>, never the person's name.
   Companies with their own CV server (lib/cv-store.ts) get "-d" paths, which never touch Supabase. */

const files = () => createAdminClient().storage.from("resumes");
export const ownsPath = (ownerId: string, path: string) => path.startsWith(`${ownerId}/`) && !path.split("/").includes("..");
export const resumePath = (ownerId: string, folder: string, hash: string, ext: string) => `${ownerId}/${folder}/${hash}-${Date.now()}${cvStoreFor(ownerId) ? "-d" : ""}.${ext}`;

export async function removeResumes(ownerId: string, paths: string[]) {
  const own = paths.filter((p) => ownsPath(ownerId, p));
  await externalRemove(own.filter(isExternal));
  const here = own.filter((p) => !isExternal(p));
  if (!here.length) return;
  const { error } = await files().remove(here);
  if (error) throw error;
}

export async function resumeUploadUrl(path: string) {
  if (isExternal(path)) return { url: externalUploadUrl(path), method: "POST" };
  const { data, error } = await files().createSignedUploadUrl(path);
  if (error) throw error;
  return { url: data.signedUrl, method: "PUT" };
}

export async function resumeDownloadUrl(path: string, name: string) {
  if (isExternal(path)) return externalDownloadUrl(path);
  const { data, error } = await files().createSignedUrl(path, 60, { download: name || true });
  if (error) throw error;
  return data.signedUrl;
}

export async function readResume(ownerId: string, path: string) {
  if (!ownsPath(ownerId, path)) throw new Error("forbidden_path");
  // Read only to score it with the AI: a CV on the company's own server never leaves it for that.
  if (isExternal(path)) throw new Error("cv_stays");
  const { data, error } = await files().download(path);
  if (error || !data) throw new Error(error?.message ?? "download_failed");
  return Buffer.from(await data.arrayBuffer());
}
