import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Row } from "@/lib/people/store";

/**
 * Companies that keep all applicant data on their own server (entegrasyon/cv-depo).
 * A CV travels straight between the browser and that server: it never passes through
 * this app's host and is never sent to the AI. Candidate and interview records are
 * read and written there too (lib/people/company.ts); they pass through this app's
 * host on the way to the screen but are stored nowhere else.
 *
 * CV_STORES is a JSON list. `owner` is the İk-Mete account id; the rest dresses the
 * careers page: { owner, url, secret, label, host?, slug?, osgb?, brand?: { logo, color, accent } }
 */
export interface Brand {
  logo: string;
  color: string;
  accent: string;
}
export interface CvStore {
  owner: string;
  url: string;
  secret: string;
  /** Where the files are, as told to applicants in the privacy notice. */
  label: string;
  osgb?: boolean;
  brand?: Brand;
}

const HEX = /^#[0-9a-f]{6}$/i;

function load(): CvStore[] {
  const raw = process.env.CV_STORES?.trim();
  if (!raw) return [];
  // A typo must stop the app rather than quietly send this company's CVs to Supabase.
  const list = JSON.parse(raw) as CvStore[];
  for (const s of list) {
    const url = new URL(s.url);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (!/^[0-9a-f-]{36}$/.test(s.owner) || !s.label || (s.secret ?? "").length < 40 || !(url.protocol === "https:" || local)) throw new Error("CV_STORES: check owner, url (https), secret and label");
    if (s.brand && !(HEX.test(s.brand.color) && HEX.test(s.brand.accent) && s.brand.logo.startsWith("/"))) throw new Error("CV_STORES: check brand");
  }
  return list;
}

const stores = load();
export const cvStores = () => stores;
export const cvStoreFor = (ownerId: string) => stores.find((s) => s.owner === ownerId) ?? null;

/** Paths of files kept on a company's server end in "-d", so a file is always looked for where it was put. */
export const isExternal = (path: string) => /-d\.(pdf|docx)$/.test(path);

function storeOf(path: string) {
  const store = cvStoreFor(path.split("/")[0]);
  if (!store) throw new Error("this CV is on a company server that isn't configured");
  return store;
}

type Op = "yukle" | "indir" | "sil" | "var" | "liste" | "durum" | "kayitlar" | "ozetler" | "kayit" | "kaydet" | "kayitsil";
const sign = (store: CvStore, text: string) => createHmac("sha256", store.secret).update(text).digest("hex");

function link(store: CvStore, op: Op, path: string, seconds: number, bodyHash?: string) {
  const e = String(Math.floor(Date.now() / 1000) + seconds);
  const url = new URL(store.url);
  url.search = new URLSearchParams({ i: op, p: path, e, ...(bodyHash && { h: bodyHash }), s: sign(store, `${op}\n${path}\n${e}${bodyHash ? `\n${bodyHash}` : ""}`) }).toString();
  return url.href;
}

export const externalUploadUrl = (path: string) => link(storeOf(path), "yukle", path, 300);
export const externalDownloadUrl = (path: string) => link(storeOf(path), "indir", path, 60);

/** The company's server is down or refused: the panel says so instead of a vague error. */
export class CompanyServerError extends Error {
  constructor(
    message: string,
    readonly reason = "",
  ) {
    super(message);
  }
}

const POSTS = new Set<Op>(["sil", "kaydet", "kayitsil"]);
async function call<T>(store: CvStore, op: Op, path: string, body?: string): Promise<T> {
  const url = link(store, op, path, 120, body === undefined ? undefined : createHash("sha256").update(body).digest("hex"));
  let res: Response;
  try {
    res = await fetch(url, { method: POSTS.has(op) ? "POST" : "GET", body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000) });
  } catch (e) {
    throw new CompanyServerError(`company server: ${op} failed (${e instanceof Error ? e.name : "network"})`);
  }
  const answer = (await res.json().catch(() => null)) as (T & { hata?: string }) | null;
  if (!res.ok || !answer) throw new CompanyServerError(`company server: ${op} failed (${res.status} ${answer?.hata ?? ""})`, answer?.hata);
  return answer;
}

/* Records */

export type Kind = "aday" | "mulakat";
interface Stored {
  surum: number;
  veri: Row;
}
export async function recordList(store: CvStore, kind: Kind) {
  const { kayitlar, bozuk } = await call<{ kayitlar: Stored[]; bozuk: number }>(store, "kayitlar", `${store.owner}/${kind}`);
  return { rows: kayitlar.map((k) => k.veri), bozuk };
}
export async function recordRead(store: CvStore, kind: Kind, id: string) {
  const { kayit } = await call<{ kayit: Stored | null }>(store, "kayit", `${store.owner}/${kind}/${id}`);
  return kayit && { row: kayit.veri, version: kayit.surum };
}
/** False when the record isn't at `version` any more (null: it must not exist yet). */
export async function recordWrite(store: CvStore, kind: Kind, row: Row, version: number | null) {
  try {
    await call(store, "kaydet", `${store.owner}/${kind}/${row.id}`, JSON.stringify({ surum: version, veri: row }));
    return true;
  } catch (e) {
    if (e instanceof CompanyServerError && e.reason === "surum") return false;
    throw e;
  }
}
export const recordDelete = (store: CvStore, kind: Kind, id: string) => call(store, "kayitsil", `${store.owner}/${kind}/${id}`);

export interface Summary {
  id: string;
  job_id: string | null;
  stage: string;
  consent_at: string | null;
  updated_at: string;
  ai_status: string;
  resume_path: string | null;
  eposta_izi: string;
}
/** Every candidate without personal data. Throws if any record can't be opened: deciding on a partial list could delete CVs still in use. */
export async function recordSummaries(store: CvStore) {
  const { kayitlar, bozuk } = await call<{ kayitlar: Summary[]; bozuk: number }>(store, "ozetler", `${store.owner}/aday`);
  if (bozuk) throw new CompanyServerError(`company server: ${bozuk} record(s) can't be opened`);
  return kayitlar;
}
export const emailMark = (store: CvStore, email: string) => sign(store, `eposta\n${email}`);

/* CV files */

export async function externalRemove(paths: string[]) {
  for (const p of paths) await call(storeOf(p), "sil", p);
}
export const externalInfo = (path: string) => call<{ var: boolean; boyut: number }>(storeOf(path), "var", path);
export async function externalList(store: CvStore) {
  const { dosyalar } = await call<{ dosyalar: { yol: string; saat: number }[] }>(store, "liste", store.owner);
  return dosyalar.map((d) => ({ path: d.yol, at: d.saat * 1000 }));
}

/* An applicant isn't signed in: this proves the path they send back is the one we gave them, for that role. */
const TICKET_S = 30 * 60;
export function applyTicket(store: CvStore, path: string, jobId: string) {
  const exp = Math.floor(Date.now() / 1000) + TICKET_S;
  return `${exp}.${sign(store, `basvuru\n${path}\n${jobId}\n${exp}`)}`;
}
export function checkApplyTicket(store: CvStore, path: string, jobId: string, ticket: string) {
  const [exp, sig = ""] = ticket.split(".");
  const want = Buffer.from(sign(store, `basvuru\n${path}\n${jobId}\n${exp}`));
  const got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want) && Number(exp) * 1000 > Date.now();
}
