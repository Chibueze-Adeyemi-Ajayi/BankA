import { jiloMissing, startUpgrade } from "@/lib/jilo";
import { friendlyKycError } from "@/lib/kycErrors";
import { syncKyc } from "@/lib/kycSync";
import { bad, currentUser, unauthorized } from "@/lib/session";
import { nextTier, parseTier } from "@/lib/tiers";
import { snapshot } from "@/lib/view";

/** Starts an upgrade to the next tier and returns the hosted page to show. Body: { target: "TIER_2" | "TIER_3" }. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return unauthorized();
  const missing = jiloMissing();
  if (missing.length) return bad(`Jilo is not connected yet. Set ${missing.join(" and ")} in .env.local and restart.`, 503);
  if (!user.tier) return bad("Verify your identity first, then you can upgrade.", 409);

  await syncKyc(user);                                       // the tier Jilo holds is the one that counts
  const b = (await req.json().catch(() => null)) as { target?: unknown } | null;
  const target = parseTier(b?.target);
  if (!target || target !== nextTier(user.tier)) return bad("You can only upgrade to the next tier.", 409);
  if (user.upgrade?.status === "PENDING") return bad("Your last upgrade is still being reviewed.", 409);

  const r = await startUpgrade(user, target);
  if (!r.ok || !r.data?.iframe_url || !r.data.upgrade_id) return bad(friendlyKycError(r.message, user.idType), 400);
  user.upgrade = { id: r.data.upgrade_id, target, status: "AWAITING_DOCUMENTS", startedAt: new Date().toISOString(), expiresAt: r.data.expires_at };
  return Response.json({ iframeUrl: r.data.iframe_url, upgradeId: r.data.upgrade_id, steps: r.data.steps ?? [], expiresAt: r.data.expires_at ?? null, ...snapshot(user) });
}
