import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, withAccount } from "@/lib/people/api";
import { deleteInterview, log } from "@/lib/people/store";

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAccount(async ({ user }) => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) return fail("bad_request", 400);
    const gone = await deleteInterview(user.id, id);
    if (!gone) return fail("not_found", 404);
    await log(user.id, "interview", gone.candidate_id);
    return NextResponse.json({ ok: true });
  });
}
