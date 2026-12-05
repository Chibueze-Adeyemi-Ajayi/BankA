import { randomUUID } from "node:crypto";
import { sentToday } from "@/lib/db";
import { bad, currentUser, unauthorized } from "@/lib/session";
import { checkTransfer } from "@/lib/tiers";
import { snapshot } from "@/lib/view";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return unauthorized();
  const b = (await req.json().catch(() => null)) as { toName?: unknown; amount?: unknown; note?: unknown } | null;
  const name = typeof b?.toName === "string" ? b.toName.trim().slice(0, 60) : "";
  const note = typeof b?.note === "string" ? b.note.trim().slice(0, 80) : "";
  const amount = typeof b?.amount === "number" ? Math.round(b.amount * 100) / 100 : NaN;
  if (!name) return bad("Choose who to send to.");

  const check = checkTransfer(user.tier, amount, sentToday(user), user.balance);
  if (!check.ok) return Response.json({ error: check.reason, needsUpgrade: check.needsUpgrade }, { status: 403 });

  user.balance = Math.round((user.balance - amount) * 100) / 100;
  user.txns.unshift({ id: randomUUID(), kind: "out", name, amount, note: note || "Transfer", category: "Transfer", at: new Date().toISOString() });
  return Response.json(snapshot(user));
}
