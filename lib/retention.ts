import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteCandidates, log, removeResumes } from "@/lib/people/store";
import { cvStores, externalList, externalRemove, recordSummaries } from "@/lib/cv-store";
import { LOG_RETENTION_DAYS, RETENTION_DAYS } from "@/lib/legal";

const DAY = 86_400_000;
/** An upload not attached to a candidate after this long was abandoned. */
const STRAY_MS = 2 * DAY;
type Db = ReturnType<typeof createAdminClient>;

/** CVs first: if that fails the rows stay and the next run retries, so no CV is left behind unseen. */
async function remove(db: Db, rows: { id: string; owner_id: string; resume_path: string | null }[]) {
  for (const owner of new Set(rows.map((r) => r.owner_id))) await removeResumes(owner, rows.flatMap((r) => (r.owner_id === owner && r.resume_path ? [r.resume_path] : [])));
  const { error } = await db.from("candidates").delete().in("id", rows.map((r) => r.id));
  if (error) throw error;
  await Promise.all(rows.map((r) => log(r.owner_id, "expired", r.id, null)));
}

/**
 * Keeps the promise in the candidate privacy notice: people whose record nobody
 * touched for RETENTION_DAYS are deleted together with their CV. Hired people stay,
 * their file is then part of the employer's personnel records.
 */
export async function purgeExpired(now = Date.now()) {
  const db = createAdminClient();
  const cutoff = new Date(now - RETENTION_DAYS * DAY).toISOString();
  let deleted = 0;
  // A company server that is down only delays its own clean-up until tomorrow.
  const failed: string[] = [];
  for (let round = 0; round < 40; round++) {
    let query = db.from("candidates").select("id,owner_id,resume_path").lt("updated_at", cutoff).neq("stage", "hired");
    if (failed.length) query = query.not("owner_id", "in", `(${failed.join(",")})`);
    const { data, error } = await query.order("owner_id").limit(100);
    if (error) throw error;
    if (!data?.length) break;
    const owner = data[0].owner_id as string;
    const rows = data.filter((r) => r.owner_id === owner);
    try {
      await remove(db, rows);
      deleted += rows.length;
    } catch (e) {
      failed.push(owner);
      console.error("[retention] one account skipped:", e instanceof Error ? e.message : e);
    }
  }
  for (const store of cvStores()) {
    try {
      const old = (await recordSummaries(store)).filter((s) => s.updated_at < cutoff && s.stage !== "hired").map((s) => s.id);
      const gone = await deleteCandidates(store.owner, old);
      await Promise.all(gone.map((id) => log(store.owner, "expired", id, null)));
      deleted += gone.length;
    } catch (e) {
      console.error("[retention] company server skipped:", e instanceof Error ? e.message : e);
    }
  }
  const { error } = await db.from("access_log").delete().lt("at", new Date(now - LOG_RETENTION_DAYS * DAY).toISOString());
  if (error) console.error("[retention] access log not trimmed:", error.message);
  return deleted;
}

async function listFiles(db: Db, prefix: string): Promise<{ path: string; at: number }[]> {
  const out: { path: string; at: number }[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await db.storage.from("resumes").list(prefix, { limit: 100, offset });
    if (error) throw error;
    for (const f of data) {
      const path = prefix ? `${prefix}/${f.name}` : f.name;
      if (f.id) out.push({ path, at: new Date(f.created_at ?? Date.now()).getTime() });
      else out.push(...(await listFiles(db, path)));
    }
    if (data.length < 100) return out;
  }
}

/** Accounts among `owners` that certainly no longer exist. Any doubt (an outage, wrong keys) throws instead. */
export async function goneAccounts(owners: string[]) {
  const auth = createAdminClient().auth.admin;
  const { data: some, error: listError } = await auth.listUsers({ page: 1, perPage: 1 });
  if (listError) throw listError;
  if (!some.users.length) throw new Error("account list is empty; refusing to clean up");
  const gone: string[] = [];
  for (const id of owners) {
    const { data, error } = await auth.getUserById(id);
    if (data?.user) continue;
    if (error?.code !== "user_not_found") throw error ?? new Error("account lookup failed");
    gone.push(id);
  }
  if (gone.length > Math.max(3, owners.length / 2)) throw new Error(`${gone.length} of ${owners.length} accounts look deleted; refusing to clean up`);
  return gone;
}

/** Abandoned uploads on companies' own servers. What a closed account leaves there belongs to the company and stays. */
async function purgeCompanyStrays(now: number) {
  let removed = 0;
  for (const store of cvStores()) {
    try {
      // Files first: an application that arrives in between is then at worst missing from `files`, never from `linked`.
      const files = await externalList(store);
      const linked = new Set((await recordSummaries(store)).map((s) => s.resume_path));
      if (!linked.size && files.length > 3) throw new Error(`${files.length} CVs but no records; refusing to clean up`);
      const strays = files.filter((f) => !linked.has(f.path) && now - f.at > STRAY_MS).map((f) => f.path);
      await externalRemove(strays);
      removed += strays.length;
    } catch (e) {
      console.error("[retention] company server skipped:", e instanceof Error ? e.message : e);
    }
  }
  return removed;
}

/** Deleting an account takes its candidates along, but not their files: remove those and abandoned uploads. */
export async function purgeStrayFiles(now = Date.now()) {
  const db = createAdminClient();
  const files = await listFiles(db, "");
  const owners = new Set(files.map((f) => f.path.split("/")[0]));
  const linked = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("candidates").select("resume_path").not("resume_path", "is", null).order("id").range(from, from + 999);
    if (error) throw error;
    for (const r of data) linked.add(r.resume_path as string);
    if (data.length < 1000) break;
  }
  const gone = await goneAccounts([...owners]);
  const strays = files.filter((f) => !linked.has(f.path) && (gone.includes(f.path.split("/")[0]) || now - f.at > STRAY_MS)).map((f) => f.path);
  for (let i = 0; i < strays.length; i += 100) {
    const { error } = await db.storage.from("resumes").remove(strays.slice(i, i + 100));
    if (error) throw error;
  }
  return strays.length + (await purgeCompanyStrays(now));
}
