import { describe, expect, it } from "vitest";
import { parseHostedEvent } from "./hostedEvents";

describe("parseHostedEvent", () => {
  it("reads the events Jilo's pages send, as objects or JSON strings, flat or under data", () => {
    expect(parseHostedEvent({ type: "LIVENESS_COMPLETE", status: "COMPLETED" })).toEqual({ kind: "complete", status: "COMPLETED" });
    expect(parseHostedEvent(JSON.stringify({ type: "DOCUMENT_SCAN_COMPLETE", data: { status: "EDD_REQUIRED" } }))).toEqual({ kind: "complete", status: "EDD_REQUIRED" });
    expect(parseHostedEvent({ type: "LIVENESS_NEXT_STEP", iframe_url: "https://x/y" })).toEqual({ kind: "next", url: "https://x/y" });
    expect(parseHostedEvent({ type: "DOCUMENT_SCAN_NEXT_STEP", data: { iframe_url: "https://x/z" } })).toEqual({ kind: "next", url: "https://x/z" });
    expect(parseHostedEvent({ type: "TIER_UPGRADE_SUBMITTED", upgrade_id: "u1", status: "PENDING" })).toEqual({ kind: "submitted", upgradeId: "u1", status: "PENDING" });
    expect(parseHostedEvent({ type: "TIER_UPGRADE_EXPIRED" })).toEqual({ kind: "expired" });
  });

  it("treats every Close and Back as the customer leaving", () => {
    for (const type of ["TIER_UPGRADE_CLOSE", "LIVENESS_CLOSE", "DOCUMENT_SCAN_CLOSE", "LIVENESS_BACK", "DOCUMENT_SCAN_BACK"]) expect(parseHostedEvent({ type })).toEqual({ kind: "closed" });
  });

  it("ignores anything it does not know, and anything that is not a message", () => {
    expect(parseHostedEvent({ type: "CHALLENGE_INSTRUCTION", challenge: {} })).toEqual({ kind: "ignore" });
    expect(parseHostedEvent({ type: "LIVENESS_NEXT_STEP" })).toEqual({ kind: "ignore" });     // no url to load
    expect(parseHostedEvent("not json")).toEqual({ kind: "ignore" });
    expect(parseHostedEvent(null)).toEqual({ kind: "ignore" });
    expect(parseHostedEvent(42)).toEqual({ kind: "ignore" });
  });
});
