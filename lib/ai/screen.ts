import { GoogleGenAI } from "@google/genai";
import mammoth from "mammoth";
import { z } from "zod";

/**
 * Server-only: reads a CV with Google Gemini and scores it against every open
 * role's criteria. Used by the import and re-screen route handlers.
 */

export const isAiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

/** Override with GEMINI_MODEL; the default is the SDK's documented model. */
const MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

export const PDF_MIME = "application/pdf";
export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const Bilingual = z.object({ tr: z.string(), en: z.string() });

const ScreeningSchema = z.object({
  candidate: z.object({
    name: z.string(),
    email: z.string(),
    location: z.string(),
    experience: z.string(),
  }),
  summary: Bilingual,
  skills: z.array(z.object({ label: Bilingual, value: z.number() })),
  matches: z.array(z.object({ job_id: z.string(), score: z.number(), reason: Bilingual })),
});

export type Screening = z.infer<typeof ScreeningSchema>;

export interface ScreeningJob {
  id: string;
  title: string;
  dept: string;
  location: string;
  requirements: string;
}

const SYSTEM = `You are a senior talent acquisition specialist screening resumes for a hiring team.

You receive one resume and the open roles with their criteria. Assess the candidate against every role.

Scoring (0-100 per role): weigh how well the documented experience, skills and seniority meet that role's criteria. 85+ means meets nearly all criteria with clear evidence; 70-84 strong with minor gaps; 50-69 partial fit; below 50 weak fit. Base every judgement only on what the resume actually shows - never assume skills it does not mention.

Fairness: ignore age, gender, nationality, ethnicity, religion, marital or family status, disability, photos and any other protected characteristic. They must not influence any score or reason.

Output:
- candidate: name, email, location and total relevant experience (e.g. "6 yıl") exactly as found; use "" for anything the resume does not state.
- summary: 1-2 sentences on the candidate's strongest relevant evidence, in Turkish (tr) and English (en).
- skills: exactly 4 criteria taken from the best-matching role's requirements, each with a short label (tr/en) and a 0-100 score.
- matches: one entry per role given, with its job_id copied exactly, the score, and a one-sentence reason (tr/en) citing concrete evidence or the main gap. Sort best first.`;

/** AI-side failures the route handlers map to user-facing messages. */
export class AiError extends Error {}

async function resumeInput(file: Buffer, mime: string) {
  if (mime === PDF_MIME) {
    return { type: "document" as const, data: file.toString("base64"), mime_type: "application/pdf" as const };
  }
  if (mime === DOCX_MIME) {
    const { value } = await mammoth.extractRawText({ buffer: file });
    if (!value.trim()) throw new AiError("empty_resume");
    return { type: "text" as const, text: `<resume>\n${value}\n</resume>` };
  }
  throw new AiError("unsupported_file");
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export async function screenResume(file: Buffer, mime: string, jobs: ScreeningJob[]): Promise<Screening> {
  const ai = new GoogleGenAI({});
  const roles = jobs
    .map((j) => `<role job_id="${j.id}">\nTitle: ${j.title}\nDepartment: ${j.dept}\nLocation: ${j.location}\nCriteria: ${j.requirements || "(no written criteria - judge from the title)"}\n</role>`)
    .join("\n");

  const interaction = await ai.interactions.create({
    model: MODEL,
    // Candidate data is personal data: don't keep the request on Google's side.
    store: false,
    system_instruction: SYSTEM,
    input: [await resumeInput(file, mime), { type: "text", text: `Open roles:\n${roles}\n\nScreen this resume against every role.` }],
    generation_config: { thinking_level: "medium" },
    response_format: { type: "text", mime_type: "application/json", schema: z.toJSONSchema(ScreeningSchema) },
  });

  const raw = interaction.output_text;
  if (!raw) throw new AiError("ai_empty");
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new AiError("ai_unparseable");
  }
  const parsed = ScreeningSchema.safeParse(json);
  if (!parsed.success) throw new AiError("ai_unparseable");
  const out = parsed.data;

  const known = new Set(jobs.map((j) => j.id));
  return {
    ...out,
    skills: out.skills.slice(0, 6).map((s) => ({ ...s, value: clamp(s.value) })),
    matches: out.matches
      .filter((m) => known.has(m.job_id))
      .map((m) => ({ ...m, score: clamp(m.score) }))
      .sort((a, b) => b.score - a.score),
  };
}
