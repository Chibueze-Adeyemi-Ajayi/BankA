import { describe, expect, it } from "vitest";
import { friendlyKycError } from "./kycErrors";

describe("friendlyKycError", () => {
  it("turns the duplicate-ID message into one a customer can act on, without the other user id", () => {
    const raw = "This BVN has already completed onboarding for this institution, under user_id user-009999987900100. Use that user_id.";
    const text = friendlyKycError(raw, "BVN");
    expect(text).toBe("This BVN has already been verified. Please check the number and try again. If it is yours and you did not register it, please contact BankA support.");
    expect(text).not.toContain("user-0099");
    expect(text).not.toMatch(/user_id/);
    expect(friendlyKycError(raw.replace("BVN", "NIN"), "NIN")).toContain("This NIN has already been verified.");
  });

  it("says the same plain things for the other failures and never shows a developer message", () => {
    expect(friendlyKycError("fetch failed")).toMatch(/could not reach the verification service/);
    expect(friendlyKycError("Jilo refused the API key.")).toMatch(/temporarily unavailable/);
    expect(friendlyKycError("Workflow not found")).toMatch(/not set up correctly/);
    expect(friendlyKycError("Name does not match the registry", "NIN")).toMatch(/do not match your NIN record/);
    const unknown = friendlyKycError("java.lang.NullPointerException at io.openiv.kyc");
    expect(unknown).toBe("We could not start your verification. Please check your details and try again, or contact BankA support.");
    expect(unknown).not.toMatch(/java|io\.openiv/);
  });

  it("passes Jilo's own customer wording through unchanged", () => {
    const own = "This BVN has already been verified. Please check the number and try again. If it is yours and you did not register it, please contact support.";
    expect(friendlyKycError(own, "BVN")).toBe(own);
    const blocked = "We are not able to open an account for you at this time. Please contact support if you would like to know more.";
    expect(friendlyKycError(blocked)).toBe(blocked);
  });
});
