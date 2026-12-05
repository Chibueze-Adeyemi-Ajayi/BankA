import { jiloMissing } from "@/lib/jilo";
import { beginVerification } from "@/lib/kycFlow";
import { syncKyc } from "@/lib/kycSync";
import { bad, currentUser, unauthorized } from "@/lib/session";
import { snapshot } from "@/lib/view";

/** Starts (or restarts) the Tier 1 verification with Jilo and returns the hosted page to show. */
export async function POST() {
  const user = await currentUser();
  if (!user) return unauthorized();
  const missing = jiloMissing();
  if (missing.length) return bad(`Jilo is not connected yet. Set ${missing.join(" and ")} in .env.local and restart.`, 503);
  if (user.tier) return bad("Your identity is already verified.", 409);

  const begun = await beginVerification(user);
  if (!begun.ok) {
    user.kycStatus = "FAILED";
    user.kycMessage = begun.error;
    return bad(begun.error, begun.httpStatus);
  }
  user.onboardingSessionId = begun.sessionId ?? undefined;
  user.kycStatus = "IN_PROGRESS";
  user.kycMessage = undefined;
  // Every step was server-side and the outcome is already known: no page to show.
  if (!begun.iframeUrl) {
    await syncKyc(user);
    return Response.json({ iframeUrl: null, sessionId: begun.sessionId, status: begun.status, matched: begun.matched, ...snapshot(user) });
  }
  return Response.json({ iframeUrl: begun.iframeUrl, sessionId: begun.sessionId, status: begun.status, matched: begun.matched });
}
