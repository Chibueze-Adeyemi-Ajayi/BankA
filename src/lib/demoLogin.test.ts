import { describe, expect, it } from "vitest";
import { demoAccount } from "./demoLogin";

describe("demoAccount", () => {
  it("builds a stand-in account that keeps the Jilo id so the upgrade is started for that customer", () => {
    const a = demoAccount("  cust-8f3a21  ", "Ada Obi Eze");
    expect(a?.id).toBe("cust-8f3a21");
    expect([a?.firstName, a?.lastName]).toEqual(["Ada", "Obi Eze"]);
    expect(a?.email).toBe("cust-8f3a21@demo.banka.test");
  });
  it("gives a placeholder name when none is typed, and a different password every time", () => {
    const a = demoAccount("cust-1", "");
    expect([a?.firstName, a?.lastName]).toEqual(["Demo", "Customer"]);
    expect(demoAccount("cust-1", undefined)?.password).not.toBe(a?.password);
  });
  it("refuses an id that is empty, too short, or has characters Jilo would not use", () => {
    for (const bad of ["", "ab", "has space", "semi;colon", "../etc", 42, null, "x".repeat(65)]) expect(demoAccount(bad, "A B")).toBeNull();
  });
});
