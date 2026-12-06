import type { User } from "./db";

/**
 * Test shortcut: treat the customer as verified on Tier 1 without waiting for the officer's review in Jilo, so the tier upgrade (the second
 * half of the test) can be tried. It only changes BankA's own view; Jilo's record is untouched, and the next sync never takes the tier back.
 * Does nothing for a customer who already has a tier.
 */
export function markVerifiedForTest(user: User): void {
  if (user.tier) return;
  user.kycStatus = "COMPLETED";
  user.kycMessage = undefined;
  user.tier = "TIER_1";
}
