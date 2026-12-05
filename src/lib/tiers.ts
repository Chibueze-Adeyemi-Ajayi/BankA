/** BankA's own account tiers. They mirror the customer tier Jilo keeps (TIER_1 to TIER_3); the limits below are BankA demo limits, not regulation. */
export type Tier = "TIER_1" | "TIER_2" | "TIER_3";

export interface TierInfo {
  n: 1 | 2 | 3;
  name: string;
  dailyLimit: number;
  maxBalance: number | null;
  blurb: string;
  asks: string;
}

export const TIER_ORDER: Tier[] = ["TIER_1", "TIER_2", "TIER_3"];

export const TIERS: Record<Tier, TierInfo> = {
  TIER_1: { n: 1, name: "Tier 1", dailyLimit: 50_000, maxBalance: 300_000, blurb: "Starter account", asks: "Your BVN or NIN and a quick face check" },
  TIER_2: { n: 2, name: "Tier 2", dailyLimit: 200_000, maxBalance: 500_000, blurb: "Everyday banking", asks: "A government ID and a selfie" },
  TIER_3: { n: 3, name: "Tier 3", dailyLimit: 1_000_000, maxBalance: null, blurb: "Full account", asks: "Proof of address and more documents" },
};

export function parseTier(value: unknown): Tier | null {
  return typeof value === "string" && (TIER_ORDER as string[]).includes(value) ? (value as Tier) : null;
}

/** The tier after this one, or null at the top. A customer with no tier yet has Tier 1 as their next. */
export function nextTier(current: Tier | null): Tier | null {
  if (current === null) return "TIER_1";
  const i = TIER_ORDER.indexOf(current);
  return i >= 0 && i < TIER_ORDER.length - 1 ? TIER_ORDER[i + 1] : null;
}

export type TransferCheck = { ok: true } | { ok: false; reason: string; needsUpgrade: boolean };

/** May this customer send this amount, given what they have already sent today? */
export function checkTransfer(tier: Tier | null, amount: number, sentToday: number, balance: number): TransferCheck {
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, reason: "Enter an amount above zero.", needsUpgrade: false };
  if (tier === null) return { ok: false, reason: "Verify your identity to start sending money.", needsUpgrade: true };
  if (amount > balance) return { ok: false, reason: "You do not have enough balance for that.", needsUpgrade: false };
  const info = TIERS[tier];
  if (sentToday + amount > info.dailyLimit) {
    const left = Math.max(0, info.dailyLimit - sentToday);
    const next = nextTier(tier);
    return {
      ok: false,
      reason: `${info.name} lets you send up to ${naira(info.dailyLimit)} a day. You can send ${naira(left)} more today.${next ? ` Upgrade to ${TIERS[next].name} to send more.` : ""}`,
      needsUpgrade: next !== null,
    };
  }
  return { ok: true };
}

export function naira(value: number, fraction = 0): string {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: fraction, maximumFractionDigits: fraction }).format(value);
}
