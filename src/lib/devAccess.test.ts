import { describe, expect, it } from "vitest";
import { devConsoleEnabled } from "./devAccess";

describe("devConsoleEnabled", () => {
  it("is on while developing, off in production, and on in production only when asked", () => {
    expect(devConsoleEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(devConsoleEnabled({})).toBe(true);
    expect(devConsoleEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(devConsoleEnabled({ NODE_ENV: "production", BANKA_DEV_CONSOLE: "false" })).toBe(false);
    expect(devConsoleEnabled({ NODE_ENV: "production", BANKA_DEV_CONSOLE: "true" })).toBe(true);
    expect(devConsoleEnabled({ NODE_ENV: "production", BANKA_DEV_CONSOLE: "yes" })).toBe(false);     // only the exact word counts
  });
});
