import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createUser, readLog, resetAll } from "./db";
import { jilo, jiloMissing, readCustomer, readUpgrade, startOnboarding, startUpgrade, toE164 } from "./jilo";
import { syncKyc, syncUpgrade } from "./kycSync";

function answer(body: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
}

beforeEach(() => {
  resetAll();
  process.env.JILO_API_KEY = "jilo_sk_test_abc";
  process.env.JILO_WORKFLOW_ID = "wf-1";
  process.env.JILO_BASE_URL = "https://sandbox.example/";
  delete process.env.JILO_TIER2_WORKFLOW_ID;
  delete process.env.JILO_TIER3_WORKFLOW_ID;
});
afterEach(() => vi.unstubAllGlobals());

const person = () => createUser({ firstName: "Isaac", lastName: "Thompson", email: "i@x.co", phone: "08012345678", password: "password123", dob: "2000-06-28", idType: "BVN", idNo: "22222222222" });

describe("the Jilo client", () => {
  it("says what is still to be set", () => {
    expect(jiloMissing()).toEqual([]);
    delete process.env.JILO_API_KEY;
    delete process.env.JILO_WORKFLOW_ID;
    expect(jiloMissing()).toEqual(["JILO_API_KEY", "JILO_WORKFLOW_ID"]);
  });

  it("normalises Nigerian phone numbers", () => {
    expect(toE164("0801 234 5678")).toBe("+2348012345678");
    expect(toE164("2348012345678")).toBe("+2348012345678");
    expect(toE164("+2348012345678")).toBe("+2348012345678");
  });

  it("sends the key in X-API-Key, takes the data out of the envelope, and logs the call without the full ID number", async () => {
    const f = answer({ success: true, msg: "success", data: { status: "ACTION_REQUIRED", session_id: "s1", iframe_url: "https://verify/x" } });
    vi.stubGlobal("fetch", f);
    const user = person();
    const r = await startOnboarding(user);
    expect(r.ok).toBe(true);
    expect(r.data?.iframe_url).toBe("https://verify/x");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://sandbox.example/api/v1/kyc/onboarding/initiate");
    expect((init.headers as Record<string, string>)["X-API-Key"]).toBe("jilo_sk_test_abc");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ workflow_id: "wf-1", user_id: user.id, applicant: { first_name: "Isaac", last_name: "Thompson", id_type: "BVN", id_no: "22222222222", date_of_birth: "2000-06-28", phone_number: "+2348012345678", email: "i@x.co" } });
    expect(body.applicant).not.toHaveProperty("middle_name");
    const logged = readLog()[0];
    expect(JSON.stringify(logged)).not.toContain("22222222222");
    expect(JSON.stringify(logged)).not.toContain("jilo_sk_test_abc");
  });

  it("also accepts an answer that is the data on its own, and reports a refusal plainly", async () => {
    vi.stubGlobal("fetch", answer({ status: "ACTION_REQUIRED", session_id: "s2" }));
    expect((await jilo("POST", "/x")).data).toMatchObject({ session_id: "s2" });
    vi.stubGlobal("fetch", answer({ success: false, msg: "Workflow not found", data: null }, 404));
    const bad = await jilo("POST", "/x");
    expect(bad.ok).toBe(false);
    expect(bad.message).toBe("Workflow not found");
    vi.stubGlobal("fetch", answer({}, 401));
    expect((await jilo("GET", "/x")).message).toMatch(/refused the API key/);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
    const down = await jilo("GET", "/x");
    expect(down.ok).toBe(false);
    expect(down.message).toBe("ECONNREFUSED");
  });

  it("reads the customer by exact user id and starts an upgrade with the target tier's workflow", async () => {
    vi.stubGlobal("fetch", answer({ success: true, data: { content: [{ user_id: "other", tier: "TIER_3" }, { user_id: "me", latest_status: "COMPLETED", tier: "TIER_1" }] } }));
    expect((await readCustomer("me")).row).toMatchObject({ tier: "TIER_1" });
    const f = answer({ success: true, data: { upgrade_id: "up1", iframe_url: "https://verify/t?t=1", steps: [] } });
    vi.stubGlobal("fetch", f);
    process.env.JILO_TIER3_WORKFLOW_ID = "wf-3";
    await startUpgrade(person(), "TIER_3");
    await startUpgrade(person(), "TIER_2");
    const sent = f.mock.calls.map((c) => JSON.parse((c as unknown as [string, RequestInit])[1].body as string));
    expect(sent[0]).toMatchObject({ target_tier: "TIER_3", workflow_id: "wf-3" });
    expect(sent[1]).toMatchObject({ target_tier: "TIER_2", workflow_id: "wf-1" });    // falls back to the main workflow
    vi.stubGlobal("fetch", answer({ success: true, data: { status: "PENDING" } }));
    expect((await readUpgrade("a b")).data?.status).toBe("PENDING");
  });
});

describe("keeping BankA in line with Jilo", () => {
  it("takes status, tier and risk from the customer record", async () => {
    const u = person();
    vi.stubGlobal("fetch", answer({ success: true, data: { content: [{ user_id: u.id, latest_status: "COMPLETED", tier: "TIER_2", latest_risk_score: 12 }] } }));
    await syncKyc(u);
    expect(u).toMatchObject({ kycStatus: "COMPLETED", tier: "TIER_2", riskScore: 12 });
    vi.stubGlobal("fetch", answer({ success: true, data: { content: [{ user_id: u.id, latest_status: "COMPLETED", tier: null }] } }));
    const fresh = person();
    vi.stubGlobal("fetch", answer({ success: true, data: { content: [{ user_id: fresh.id, latest_status: "COMPLETED", tier: null }] } }));
    await syncKyc(fresh);
    expect(fresh.tier).toBe("TIER_1");                                          // completed with no tier named: the first tier
  });

  it("marks a review or a failure without giving a tier", async () => {
    const u = person();
    vi.stubGlobal("fetch", answer({ success: true, data: { content: [{ user_id: u.id, latest_status: "EDD_REQUIRED" }] } }));
    await syncKyc(u);
    expect(u.kycStatus).toBe("EDD_REQUIRED");
    expect(u.tier).toBeNull();
    expect(u.kycMessage).toMatch(/manual review/);
    vi.stubGlobal("fetch", answer({ success: true, data: { content: [{ user_id: u.id, latest_status: "FAILED" }] } }));
    await syncKyc(u);
    expect(u.kycStatus).toBe("FAILED");
    expect(u.tier).toBeNull();
    vi.stubGlobal("fetch", answer({ success: true, data: { content: [] } }));       // not in the roster yet: nothing changes
    await syncKyc(u);
    expect(u.kycStatus).toBe("FAILED");
  });

  it("follows an upgrade from waiting, to under review, to approved and raises the tier", async () => {
    const u = person();
    u.tier = "TIER_1";
    u.upgrade = { id: "up1", target: "TIER_2", status: "AWAITING_DOCUMENTS", startedAt: new Date().toISOString() };
    vi.stubGlobal("fetch", answer({ success: true, data: { status: "PENDING" } }));
    await syncUpgrade(u);
    expect(u.upgrade.status).toBe("PENDING");
    expect(u.tier).toBe("TIER_1");

    const f = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { status: "APPROVED" } })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { content: [{ user_id: u.id, latest_status: "COMPLETED", tier: "TIER_1" }] } })));   // the roster has not caught up
    vi.stubGlobal("fetch", f);
    await syncUpgrade(u);
    expect(u.upgrade.status).toBe("APPROVED");
    expect(u.tier).toBe("TIER_2");                                                // the approval itself is trusted

    vi.stubGlobal("fetch", answer({ success: false, msg: "boom" }, 500));
    await syncUpgrade(u);
    expect(u.upgrade.status).toBe("APPROVED");                                    // a failed read changes nothing
  });
});
