const FALLBACK = "/dashboard";

/** Where to go after sign-in: only a path on this site, never another origin (e.g. "//evil.com"). */
export function safeNext(next: string | null | undefined) {
  if (!next?.startsWith("/")) return FALLBACK;
  try {
    const base = "http://internal.invalid";
    const url = new URL(next, base);
    const path = url.pathname + url.search + url.hash;
    return url.origin === base && !path.startsWith("//") ? path : FALLBACK;
  } catch {
    return FALLBACK;
  }
}
