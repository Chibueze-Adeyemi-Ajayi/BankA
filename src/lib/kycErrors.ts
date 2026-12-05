/**
 * What the customer reads when verification cannot start. Jilo's own messages are written for developers (they can name the
 * existing user id, say which key was refused, and so on); a bank app shows something a customer can act on. The raw answer is
 * still in the Jilo console beside the phone.
 */
const CUSTOMER_WORDING = [
  "has already been verified", "is still being reviewed", "already in progress", "not able to open an account", "something went wrong on our side",
  "no longer open", "could not find this verification", "we could not use that photo", "no longer available", "link is not valid", "link has expired",
];

export function friendlyKycError(message: string, idType: "BVN" | "NIN" = "BVN"): string {
  const m = message.toLowerCase();
  // Jilo's own customer wording (its onboarding refusals and hosted-page errors) is already written for the person: show it as it is.
  if (CUSTOMER_WORDING.some((w) => m.includes(w))) return message.trim();
  if (m.includes("already completed onboarding") || m.includes("already been onboarded") || m.includes("already onboarded")) {
    return `This ${idType} has already been verified. Please check the number and try again. If it is yours and you did not register it, please contact BankA support.`;
  }
  if (m.includes("could not reach") || m.includes("econnrefused") || m.includes("fetch failed") || m.includes("timed out") || m.includes("timeout") || m.includes("aborted")) {
    return "We could not reach the verification service. Please check your connection and try again in a moment.";
  }
  if (m.includes("refused the api key") || m.includes("bad key") || m.includes("unauthor") || m.includes("forbidden")) {
    return "Verification is temporarily unavailable. Please try again later, or contact BankA support if it keeps happening.";
  }
  if (m.includes("workflow")) {
    return "Verification is not set up correctly yet. Please contact BankA support.";
  }
  if (m.includes("not match") || m.includes("mismatch") || m.includes("does not match")) {
    return `The details you gave do not match your ${idType} record. Check your name, date of birth and phone number, then try again.`;
  }
  if (m.includes("not found") || m.includes("invalid") && (m.includes("bvn") || m.includes("nin"))) {
    return `We could not find that ${idType}. Check the number and try again.`;
  }
  if (m.includes("could_not_verify") || m === "failed") {
    return `We could not confirm those details against your ${idType} record. Check your name, date of birth and phone number, then try again.`;
  }
  return "We could not start your verification. Please check your details and try again, or contact BankA support.";
}
