import type { User } from "./db";
import { friendlyKycError } from "./kycErrors";
import { startOnboarding, type Directive } from "./jilo";

export type Begin =
  | { ok: true; iframeUrl: string | null; sessionId: string | null; status: string | null; matched: string[] }
  | { ok: false; error: string; httpStatus: number };

const FIELD_WORDS: Record<string, string> = { name: "your name", date_of_birth: "your date of birth", phone_number: "your phone number", phone: "your phone number" };

/** The fields Jilo says it matched against the national record, in words ("your name", "your date of birth"). */
export function matchedFields(directive: Directive | null | undefined): string[] {
  const lookup = directive?.step_results?.find((s) => s.action === "ID_LOOKUP");
  if (!lookup?.field_results) return [];
  return Object.entries(lookup.field_results).filter(([, v]) => v === "MATCHED").map(([k]) => FIELD_WORDS[k]).filter((w): w is string => !!w);
}

/**
 * Opens a Tier 1 verification with Jilo for this customer: Jilo checks the details against the national record (the ID lookup
 * runs as soon as it starts), then hands back the face-check page. Refused (an ID already verified, details that do not match, a
 * service that cannot be reached) comes back as plain words for the customer. Nothing here changes the account.
 */
export async function beginVerification(user: User): Promise<Begin> {
  const r = await startOnboarding(user);
  if (!r.ok || !r.data) {
    return { ok: false, error: friendlyKycError(r.message, user.idType), httpStatus: r.status === 401 || r.status === 403 ? 502 : 400 };
  }
  const d = r.data;
  const status = (d.final_status ?? d.status ?? null);
  if (status === "FAILED" || d.step_results?.some((s) => s.action === "ID_LOOKUP" && s.status === "FAILED")) {
    return { ok: false, error: friendlyKycError(d.error_reason ?? "could_not_verify", user.idType), httpStatus: 422 };
  }
  return { ok: true, iframeUrl: d.iframe_url ?? null, sessionId: d.session_id ?? null, status, matched: matchedFields(d) };
}
