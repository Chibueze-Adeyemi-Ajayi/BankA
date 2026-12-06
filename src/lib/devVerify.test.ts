import { describe, expect, it } from "vitest";
import type { User } from "./db";
import { markVerifiedForTest } from "./devVerify";

const user = (over: Partial<User>) => ({ kycStatus: "EDD_REQUIRED", kycMessage: "under review", tier: null, ...over }) as User;

describe("markVerifiedForTest", () => {
  it("moves a customer stuck in review onto Tier 1 and clears the review message", () => {
    const u = user({});
    markVerifiedForTest(u);
    expect(u.tier).toBe("TIER_1");
    expect(u.kycStatus).toBe("COMPLETED");
    expect(u.kycMessage).toBeUndefined();
  });

  it("leaves a customer who already has a tier alone, so it can never lower or reset one", () => {
    const u = user({ tier: "TIER_2", kycStatus: "COMPLETED", kycMessage: undefined });
    markVerifiedForTest(u);
    expect(u.tier).toBe("TIER_2");
  });
});
