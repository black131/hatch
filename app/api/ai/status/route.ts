import { NextResponse } from "next/server";
import { isAiConfigured } from "@/lib/ai/screen";

/** Lets the client show or hide AI actions without exposing the key. */
export function GET() {
  return NextResponse.json({ configured: isAiConfigured() });
}
