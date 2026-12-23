/**
 * Supabase is optional: with no URL/key in .env.local the app stays in demo
 * mode (auth bypass + lib/demo/data.ts). Everything Supabase-related checks
 * this flag first.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Routes that require a signed-in user once Supabase is connected. */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/candidates",
  "/jobs",
  "/interviews",
  "/careers",
  "/team",
  "/analytics",
  "/settings",
];
