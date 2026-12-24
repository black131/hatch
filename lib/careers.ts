import "server-only";
import type { L } from "@/lib/i18n/config";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { webUrl } from "@/lib/links";
import { cvStoreFor, type Brand } from "@/lib/cv-store";

/** Server-side reads for the public careers pages (service role, owner-filtered). */

export interface PublicCompany {
  slug: string;
  name: string;
  about: string;
  website: string;
  brand?: Brand;
  /** Set when CVs go straight to the company's own server. */
  cvHost?: { label: string; name: string };
  /** Ask for the occupational-safety certificate. */
  osgb?: boolean;
}

export interface PublicJob {
  id: string;
  title: string;
  dept: L;
  location: L;
  type: L;
  description: string;
  requirements: string;
  openedAt: string;
}

function publicCompany(row: { owner_id: string; slug: string; name: string; about: string; website: string | null }): PublicCompany {
  const store = cvStoreFor(row.owner_id);
  return {
    slug: row.slug,
    name: row.name,
    about: row.about,
    website: webUrl(row.website ?? ""),
    ...(store && { brand: store.brand, osgb: store.osgb, cvHost: { label: store.label, name: new URL(store.url).hostname } }),
  };
}

const PUBLIC_STATUSES = ["open", "interviewing"];

async function companyRow(slug: string) {
  if (!isAdminConfigured() || !/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const { data } = await createAdminClient().from("company_profiles").select("owner_id,slug,name,about,website").eq("slug", slug).maybeSingle();
  return data;
}

/** Sample jobs share the exact timestamp of the account's seed marker (one transaction). They are never public. */
export async function sampleStamp(ownerId: string): Promise<string | null> {
  const { data } = await createAdminClient().from("workspace_seeds").select("seeded_at").eq("user_id", ownerId).maybeSingle();
  return data?.seeded_at ?? null;
}

const toJob = (j: Record<string, unknown>): PublicJob => ({
  id: j.id as string,
  title: j.title as string,
  dept: j.dept as L,
  location: j.location as L,
  type: j.type as L,
  description: (j.description as string) ?? "",
  requirements: (j.requirements as string) ?? "",
  openedAt: j.opened_at as string,
});

export async function getCareers(slug: string) {
  const row = await companyRow(slug);
  if (!row) return null;
  const { data: jobs } = await createAdminClient()
    .from("jobs")
    .select("id,title,dept,location,type,description,requirements,opened_at,created_at")
    .eq("owner_id", row.owner_id)
    .in("status", PUBLIC_STATUSES)
    .order("opened_at", { ascending: false });
  const samples = await sampleStamp(row.owner_id);
  return { company: publicCompany(row), jobs: (jobs ?? []).filter((j) => j.created_at !== samples).map(toJob) };
}

export async function getCareersJob(slug: string, jobId: string) {
  const row = await companyRow(slug);
  if (!row || !/^[0-9a-f-]{36}$/.test(jobId)) return null;
  const { data: job } = await createAdminClient()
    .from("jobs")
    .select("id,title,dept,location,type,description,requirements,opened_at,created_at")
    .eq("owner_id", row.owner_id)
    .eq("id", jobId)
    .in("status", PUBLIC_STATUSES)
    .maybeSingle();
  if (!job || job.created_at === (await sampleStamp(row.owner_id))) return null;
  return { company: publicCompany(row), job: toJob(job) };
}

/** ?kaynak=linkedin → a candidate source; unknown values fall back to the careers page. */
export function sourceFromParam(value: string | string[] | undefined) {
  const v = (Array.isArray(value) ? value[0] : value)?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    linkedin: "linkedin",
    kariyernet: "kariyernet",
    "kariyer.net": "kariyernet",
    kariyer: "kariyernet",
    referans: "referral",
    referral: "referral",
    ajans: "agency",
    agency: "agency",
    diger: "other",
    other: "other",
  };
  return map[v] ?? "careers";
}
