import { describe, expect, it } from "vitest";
import { checkTransfer, nextTier, parseTier } from "./tiers";

describe("tiers", () => {
  it("moves one tier at a time and stops at the top", () => {
    expect(nextTier(null)).toBe("TIER_1");
    expect(nextTier("TIER_1")).toBe("TIER_2");
    expect(nextTier("TIER_2")).toBe("TIER_3");
    expect(nextTier("TIER_3")).toBeNull();
    expect(parseTier("TIER_2")).toBe("TIER_2");
    expect(parseTier("TIER_9")).toBeNull();
    expect(parseTier(undefined)).toBeNull();
  });

  it("refuses to send before verification and says to verify", () => {
    const c = checkTransfer(null, 1000, 0, 50_000);
    expect(c.ok).toBe(false);
    if (!c.ok) { expect(c.needsUpgrade).toBe(true); expect(c.reason).toMatch(/verify/i); }
  });

  it("holds each tier to its daily limit, counting what was already sent", () => {
    expect(checkTransfer("TIER_1", 50_000, 0, 100_000).ok).toBe(true);
    const over = checkTransfer("TIER_1", 20_000, 40_000, 100_000);
    expect(over.ok).toBe(false);
    if (!over.ok) { expect(over.needsUpgrade).toBe(true); expect(over.reason).toMatch(/Tier 2/); expect(over.reason).toMatch(/10,000/); }
    expect(checkTransfer("TIER_2", 150_000, 0, 500_000).ok).toBe(true);
    const top = checkTransfer("TIER_3", 2_000_000, 0, 5_000_000);
    expect(top.ok).toBe(false);
    if (!top.ok) expect(top.needsUpgrade).toBe(false);               // nothing above Tier 3 to offer
  });

  it("rejects nonsense amounts and amounts above the balance", () => {
    expect(checkTransfer("TIER_3", 0, 0, 100).ok).toBe(false);
    expect(checkTransfer("TIER_3", -5, 0, 100).ok).toBe(false);
    expect(checkTransfer("TIER_3", Number.NaN, 0, 100).ok).toBe(false);
    const c = checkTransfer("TIER_3", 500, 0, 100);
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.needsUpgrade).toBe(false);
  });
});
