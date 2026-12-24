// Database and storage helpers for backup.mjs.
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const e = process.env;
if (!e.NEXT_PUBLIC_SUPABASE_URL || !e.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Run with --env-file=.env.local");
export const db = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
export const sha = (b) => createHash("sha256").update(b).digest("hex");
export const must = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

export async function rows(table, key) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const page = must(await db.from(table).select("*").order(key).range(from, from + 999));
    out.push(...page);
    if (page.length < 1000) return out;
  }
}

export async function files(prefix = "") {
  const out = [];
  for (let offset = 0; ; offset += 100) {
    const page = must(await db.storage.from("resumes").list(prefix, { limit: 100, offset }));
    for (const f of page) {
      const path = prefix ? `${prefix}/${f.name}` : f.name;
      out.push(...(f.id ? [{ path, type: f.metadata?.mimetype ?? "application/pdf" }] : await files(path)));
    }
    if (page.length < 100) return out;
  }
}

export const download = async (path) => Buffer.from(await must(await db.storage.from("resumes").download(path)).arrayBuffer());
