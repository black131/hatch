import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, ownJob, withAccount } from "@/lib/people/api";
import { renameRole } from "@/lib/people/store";

/** After jobs were renamed: bring the candidates filed under them in line. */
export async function POST(request: NextRequest) {
  return withAccount(async ({ user, main }) => {
    const parsed = z.object({ jobIds: z.array(z.string().uuid()).min(1).max(100) }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("bad_request", 400);
    for (const id of parsed.data.jobIds) {
      const job = await ownJob(main, id);
      if (job) await renameRole(user.id, id, job.title);
    }
    return NextResponse.json({ ok: true });
  });
}
