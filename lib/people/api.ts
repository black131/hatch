import "server-only";
import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { CompanyServerError } from "@/lib/cv-store";

type Main = Awaited<ReturnType<typeof createClient>>;
export const fail = (error: string, status: number, detail?: string) => NextResponse.json({ error, detail }, { status });

/** Run a handler for the signed-in account; database errors become a 500 without their internals. */
export async function withAccount(run: (ctx: { user: User; main: Main }) => Promise<Response>) {
  if (!isAdminConfigured()) return fail("not_configured", 503);
  const main = await createClient();
  const {
    data: { user },
  } = await main.auth.getUser();
  if (!user) return fail("unauthorized", 401);
  try {
    return await run({ user, main });
  } catch (e) {
    console.error("[people]", (e as { message?: string })?.message ?? e);
    return e instanceof CompanyServerError ? fail("company_server", 502) : fail("server_error", 500);
  }
}

export const actorName = (user: User) => (user.user_metadata?.full_name as string | undefined) || (user.user_metadata?.name as string | undefined) || user.email || "—";

/** The account's own job, or null. Row rules in the database do the ownership check. */
export async function ownJob(main: Main, id: string) {
  const { data, error } = await main.from("jobs").select("id,title").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as { id: string; title: string } | null;
}
