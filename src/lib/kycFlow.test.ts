import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createUser, resetAll, deleteUser, getUser, startSession, userForToken } from "./db";
import { beginVerification, matchedFields } from "./kycFlow";

const reply = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
const person = () => createUser({ firstName: "Isaac", lastName: "Thompson", email: "i@x.co", phone: "08012345678", password: "password123", dob: "2000-06-28", idType: "BVN", idNo: "22222222222" });

beforeEach(() => {
  resetAll();
  process.env.JILO_API_KEY = "jilo_sk_test_abc";
  process.env.JILO_WORKFLOW_ID = "wf-1";
});
afterEach(() => vi.unstubAllGlobals());

describe("beginVerification", () => {
  it("hands back the face-check page and says which details Jilo matched to the national record", async () => {
    vi.stubGlobal("fetch", reply({ success: true, data: {
      status: "ACTION_REQUIRED", session_id: "s1", action: "LIVENESS_CHECK", iframe_url: "https://verify/x",
      step_results: [{ action: "ID_LOOKUP", status: "PASSED", field_results: { name: "MATCHED", date_of_birth: "MATCHED", phone_number: "MISMATCHED" } }],
    } }));
    const r = await beginVerification(person());
    expect(r).toMatchObject({ ok: true, iframeUrl: "https://verify/x", sessionId: "s1", matched: ["your name", "your date of birth"] });
  });

  it("refuses an identity that is already verified, in words for the customer", async () => {
    vi.stubGlobal("fetch", reply({ success: false, msg: "This BVN has already been verified. Please check the number and try again. If it is yours and you did not register it, please contact support.", data: null }, 409));
    const r = await beginVerification(person());
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.error).toMatch(/already been verified/); expect(r.httpStatus).toBe(400); }
  });

  it("refuses details that do not match the record, and a failed lookup inside an otherwise successful answer", async () => {
    vi.stubGlobal("fetch", reply({ success: true, data: { status: "FAILED", step_results: [{ action: "ID_LOOKUP", status: "FAILED" }] } }));
    const r = await beginVerification(person());
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.error).toMatch(/could not confirm those details against your BVN record/); expect(r.httpStatus).toBe(422); }
    vi.stubGlobal("fetch", reply({ success: true, data: { status: "ACTION_REQUIRED", iframe_url: "https://v/x", step_results: [{ action: "ID_LOOKUP", status: "FAILED" }] } }));
    expect((await beginVerification(person())).ok).toBe(false);
  });

  it("is a refusal, never a crash, when Jilo cannot be reached or refuses the key", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
    const down = await beginVerification(person());
    expect(down.ok).toBe(false);
    if (!down.ok) expect(down.error).toMatch(/could not reach the verification service/);
    vi.stubGlobal("fetch", reply({}, 401));
    const key = await beginVerification(person());
    if (!key.ok) { expect(key.httpStatus).toBe(502); expect(key.error).toMatch(/temporarily unavailable/); }
  });

  it("works when every step was server-side and there is no page to show", async () => {
    vi.stubGlobal("fetch", reply({ success: true, data: { status: "COMPLETED", session_id: "s9" } }));
    expect(await beginVerification(person())).toMatchObject({ ok: true, iframeUrl: null, status: "COMPLETED" });
  });
});

describe("matchedFields", () => {
  it("lists only what was matched, in words, and nothing when there is no lookup", () => {
    expect(matchedFields({ step_results: [{ action: "ID_LOOKUP", field_results: { name: "MATCHED" } }] })).toEqual(["your name"]);
    expect(matchedFields({ step_results: [{ action: "LIVENESS_CHECK" }] })).toEqual([]);
    expect(matchedFields(null)).toEqual([]);
  });
});

describe("taking back an account Jilo refused", () => {
  it("removes the account and any session it had, so nothing was opened", () => {
    const u = person();
    const token = startSession(u.id);
    expect(userForToken(token)?.id).toBe(u.id);
    deleteUser(u.id);
    expect(getUser(u.id)).toBeUndefined();
    expect(userForToken(token)).toBeUndefined();
  });
});
