import { syncKyc, syncUpgrade } from "@/lib/kycSync";
import { currentUser, unauthorized } from "@/lib/session";
import { snapshot } from "@/lib/view";

/** Reads what Jilo now records for the customer (status, tier, risk) and any open upgrade. The screens poll this. */
export async function POST() {
  const user = await currentUser();
  if (!user) return unauthorized();
  await syncKyc(user);
  if (user.upgrade && (user.upgrade.status === "AWAITING_DOCUMENTS" || user.upgrade.status === "PENDING")) await syncUpgrade(user);
  return Response.json(snapshot(user));
}
