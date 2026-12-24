import { isAiConfigured } from "@/lib/ai/screen";

/**
 * May CVs from the public application form go to Gemini? Off unless PUBLIC_AI_SCREENING=on:
 * Google's free tier must not receive personal data, so turn it on only with a paid key.
 * Even then a CV is sent only when that applicant ticked the separate consent box.
 */
export const isPublicAiOn = () => isAiConfigured() && process.env.PUBLIC_AI_SCREENING === "on";

/** Someone who applied through the form: AI may read their CV only if they agreed to it. */
export const aiBlockedFor = (c: { consent_at?: string | null; notes?: unknown }) =>
  Boolean(c.consent_at) && !(Array.isArray(c.notes) && c.notes.some((n) => (n as { aiConsent?: boolean })?.aiConsent === true));
