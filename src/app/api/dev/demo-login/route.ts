import { createUser, getUser } from "@/lib/db";
import { demoAccount } from "@/lib/demoLogin";
import { devConsoleEnabled } from "@/lib/devAccess";
import { markVerifiedForTest } from "@/lib/devVerify";
import { jiloMissing } from "@/lib/jilo";
import { syncKyc } from "@/lib/kycSync";
import { bad, signIn } from "@/lib/session";
import { snapshot } from "@/lib/view";

/**
 * Test shortcut: sign in as a customer Jilo already holds, by the id on the platform's customer record, with no sign-up or face check, and
 * land on the dashboard on Tier 1 (or the tier Jilo records, when it is connected and says completed). Off in production unless the
 * dev console is on.
 */
export async function POST(req: Request) {
  if (!devConsoleEnabled()) return Response.json({ error: "Not found." }, { status: 404 });
  const b = (await req.json().catch(() => null)) as { userId?: unknown; name?: unknown } | null;
  const input = demoAccount(b?.userId, b?.name);
  if (!input) return bad("Enter the customer id exactly as the platform shows it (letters, digits, dots, dashes, underscores).");
  const user = getUser(input.id!) ?? createUser(input);
  markVerifiedForTest(user);
  if (jiloMissing().length === 0) await syncKyc(user);
  await signIn(user.id);
  return Response.json(snapshot(user));
}
