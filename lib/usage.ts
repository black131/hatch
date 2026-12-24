import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Per-account daily counters (emails sent, CVs scored). They live in the user's
 * app_metadata, which only the service role can write, so an account can't reset
 * its own limits by editing or deleting rows. Days follow Turkey time (UTC+3).
 */
type Counter = "mail" | "ai" | "ai_public" | "cv_link";
type Usage = { day?: string } & Partial<Record<Counter, number>>;

const today = () => new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);

// Read-then-write: run one at a time per account so a parallel burst can't slip
// through. This holds per server instance, not across all of them.
const queues = new Map<string, Promise<unknown>>();

/** Emails sent today by every account together. */
export async function mailsSentToday() {
  const auth = createAdminClient().auth.admin;
  const day = today();
  let total = 0;
  for (let page = 1; ; page++) {
    const { data, error } = await auth.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) {
      const usage = u.app_metadata?.usage as Usage | undefined;
      if (usage?.day === day) total += usage.mail ?? 0;
    }
    if (data.users.length < 1000) return total;
  }
}

/** Use one unit of today's allowance. False when it is spent; throws if it can't be recorded. */
export function takeDaily(userId: string, counter: Counter, limit: number): Promise<boolean> {
  const run = async () => {
    const auth = createAdminClient().auth.admin;
    const { data, error } = await auth.getUserById(userId);
    if (error) throw error;
    const stored = (data.user.app_metadata?.usage ?? {}) as Usage;
    const usage: Usage = stored.day === today() ? stored : { day: today() };
    const used = usage[counter] ?? 0;
    if (used >= limit) return false;
    const { error: saveError } = await auth.updateUserById(userId, { app_metadata: { usage: { ...usage, [counter]: used + 1 } } });
    if (saveError) throw saveError;
    return true;
  };
  const next = (queues.get(userId) ?? Promise.resolve()).catch(() => {}).then(run);
  queues.set(userId, next);
  const forget = () => {
    if (queues.get(userId) === next) queues.delete(userId);
  };
  next.then(forget, forget);
  return next;
}
