import { NextResponse, type NextRequest } from "next/server";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { purgeExpired, purgeStrayFiles } from "@/lib/retention";

/**
 * Runs daily (vercel.json). It only removes records past the retention period
 * and what deleted accounts left behind, so an extra call does no harm; set CRON_SECRET to accept Vercel's calls only.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isAdminConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  try {
    const deleted = await purgeExpired();
    const files = await purgeStrayFiles();
    if (deleted || files) console.info(`[retention] deleted ${deleted} expired candidate(s), ${files} stray file(s)`);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[retention] failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
