import { randomUUID } from "node:crypto";
import { bad, currentUser, unauthorized } from "@/lib/session";
import { naira, TIERS } from "@/lib/tiers";
import { snapshot } from "@/lib/view";

/** Adds demo money. The balance cap of the customer's tier applies, which is the point of trying it. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return unauthorized();
  if (!user.tier) return bad("Verify your identity before you add money.", 403);
  const b = (await req.json().catch(() => null)) as { amount?: unknown } | null;
  const amount = typeof b?.amount === "number" ? Math.round(b.amount * 100) / 100 : NaN;
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) return bad("Enter an amount to add.");
  const cap = TIERS[user.tier].maxBalance;
  if (cap !== null && user.balance + amount > cap) {
    return Response.json({ error: `${TIERS[user.tier].name} accounts can hold up to ${naira(cap)}. Upgrade to hold more.`, needsUpgrade: true }, { status: 403 });
  }
  user.balance = Math.round((user.balance + amount) * 100) / 100;
  user.txns.unshift({ id: randomUUID(), kind: "in", name: "Top up", amount, note: "Added to wallet", category: "Salary", at: new Date().toISOString() });
  return Response.json(snapshot(user));
}
