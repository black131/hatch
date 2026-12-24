import { NextResponse } from "next/server";
import { isAiConfigured } from "@/lib/ai/screen";
import { cvStoreFor, cvStores } from "@/lib/cv-store";
import { createClient } from "@/lib/supabase/server";

/** Lets the client show or hide AI actions without exposing the key. */
export async function GET() {
  let cvStays = false;
  // Accounts whose CVs stay on their own server don't use the AI at all.
  if (cvStores().length) {
    const { data } = await (await createClient()).auth.getUser();
    cvStays = Boolean(data.user && cvStoreFor(data.user.id));
  }
  return NextResponse.json({ configured: isAiConfigured() && !cvStays, cvStays });
}
