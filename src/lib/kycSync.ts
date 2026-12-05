import type { User } from "./db";
import { parseTier, readCustomer, readUpgrade } from "./jilo";
import { TIER_ORDER } from "./tiers";

/** Brings BankA's view of a customer in line with what Jilo records. Jilo is the source of truth for status and tier. */
export async function syncKyc(user: User): Promise<void> {
  const { row } = await readCustomer(user.id);
  if (!row) return;
  user.riskScore = row.latest_risk_score ?? user.riskScore;
  const tier = parseTier(row.tier);
  switch (row.latest_status) {
    case "COMPLETED":
      user.kycStatus = "COMPLETED";
      user.kycMessage = undefined;
      user.tier = tier ?? user.tier ?? "TIER_1";
      break;
    case "EDD_REQUIRED":
      user.kycStatus = "EDD_REQUIRED";
      user.kycMessage = "Your verification needs a manual review by the bank. We will let you know.";
      break;
    case "FAILED":
      user.kycStatus = "FAILED";
      user.kycMessage = "We could not verify your identity. Check your details and try again.";
      break;
    default:
      if (user.kycStatus === "NOT_STARTED") user.kycStatus = "IN_PROGRESS";
  }
}

/** Reads one upgrade's status from Jilo; once approved, takes the new tier from the customer record. */
export async function syncUpgrade(user: User): Promise<void> {
  const up = user.upgrade;
  if (!up) return;
  const r = await readUpgrade(up.id);
  const status = r.data?.status;
  if (!r.ok || !status) return;
  if (status === "AWAITING_DOCUMENTS" || status === "PENDING" || status === "APPROVED" || status === "REJECTED") up.status = status;
  if (up.status === "APPROVED") {
    await syncKyc(user);
    // Jilo raises the tier on approval; if the roster has not caught up yet, trust the approval itself.
    if (user.tier === null || TIER_ORDER.indexOf(user.tier) < TIER_ORDER.indexOf(up.target)) user.tier = up.target;
  }
}
