import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { EMAIL, MAX_CV_BYTES, openRole, rateLimited } from "@/lib/apply";
import { applyTicket, cvStoreFor, externalUploadUrl } from "@/lib/cv-store";
import { resumePath } from "@/lib/people/store";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { takeDaily } from "@/lib/usage";

const Ask = z.object({
  slug: z.string().max(40),
  jobId: z.string().uuid(),
  email: z.string().trim().toLowerCase().max(120).regex(EMAIL),
  hash: z.string().regex(/^[0-9a-f]{16}$/),
  ext: z.enum(["pdf", "docx"]),
  size: z.number().int().positive(),
});

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * For companies that keep CVs on their own server: a one-off address there for this
 * applicant's CV. The file goes from their browser to the company, not through here.
 */
export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) return fail("not_configured", 503);
  if (rateLimited("cv", request.headers)) return fail("too_many", 429);
  const parsed = Ask.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("bad_request", 400);
  const { slug, jobId, email, hash, ext, size } = parsed.data;
  if (size > MAX_CV_BYTES) return fail("cv_too_large", 422);
  const role = await openRole(slug, jobId, email);
  if ("error" in role) return fail(role.error as string, role.status as number);
  const store = cvStoreFor(role.owner);
  if (!store) return fail("bad_request", 400);
  if (!(await takeDaily(role.owner, "cv_link", 300).catch(() => false))) return fail("company_full", 429);
  const path = resumePath(role.owner, randomUUID(), hash, ext);
  return NextResponse.json({ url: externalUploadUrl(path), path, ticket: applyTicket(store, path, jobId) });
}
