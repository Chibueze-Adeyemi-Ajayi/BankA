import { devConsoleEnabled } from "@/lib/devAccess";
import { markVerifiedForTest } from "@/lib/devVerify";
import { currentUser, unauthorized } from "@/lib/session";
import { snapshot } from "@/lib/view";

/** Test shortcut: skip the officer's review and put the signed-in customer on Tier 1. Off in production unless the dev console is on. */
export async function POST() {
  if (!devConsoleEnabled()) return Response.json({ error: "Not found." }, { status: 404 });
  const user = await currentUser();
  if (!user) return unauthorized();
  markVerifiedForTest(user);
  return Response.json(snapshot(user));
}
