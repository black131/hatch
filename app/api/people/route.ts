import { NextResponse } from "next/server";
import { withAccount } from "@/lib/people/api";
import { listAll, log } from "@/lib/people/store";
import { cvStoreFor } from "@/lib/cv-store";

/** Every candidate and interview of the signed-in account. */
export async function GET() {
  return withAccount(async ({ user }) => {
    const [all] = await Promise.all([listAll(user.id), log(user.id, "list")]);
    // `ownServer`: no sample workspace for these accounts, it would put candidate rows in Supabase.
    return NextResponse.json({ ...all, ownServer: Boolean(cvStoreFor(user.id)) });
  });
}
