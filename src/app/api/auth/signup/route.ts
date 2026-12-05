import { createUser, deleteUser, findByEmail } from "@/lib/db";
import { jiloMissing } from "@/lib/jilo";
import { beginVerification } from "@/lib/kycFlow";
import { bad, signIn } from "@/lib/session";
import { snapshot } from "@/lib/view";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return bad("Send the sign-up details as JSON.");
  const firstName = text(b.firstName, 60);
  const lastName = text(b.lastName, 60);
  const middleName = text(b.middleName, 60) || undefined;
  const email = text(b.email, 120).toLowerCase();
  const phone = text(b.phone, 20);
  const password = typeof b.password === "string" ? b.password : "";
  const dob = text(b.dob, 10);
  const idType = b.idType === "NIN" ? "NIN" : b.idType === "BVN" ? "BVN" : null;
  const idNo = text(b.idNo, 11);

  if (!firstName || !lastName) return bad("Enter your first and last name as they appear on your ID.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Enter a valid email address.");
  if (phone.replace(/\D/g, "").length < 10) return bad("Enter a valid phone number.");
  if (password.length < 8) return bad("Your password needs at least 8 characters.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(Date.parse(dob))) return bad("Enter your date of birth.");
  if (new Date(dob) > new Date(Date.now() - 18 * 365.25 * 86_400_000)) return bad("You must be 18 or older to open an account.");
  if (!idType) return bad("Choose BVN or NIN.");
  if (!/^\d{11}$/.test(idNo)) return bad(`Your ${idType} is 11 digits.`);
  if (findByEmail(email)) return bad("There is already an account with that email.", 409);

  const user = createUser({ firstName, middleName, lastName, email, phone, password, dob, idType, idNo });

  // The account is checked against Jilo here, as it is created: a bank does not open an account for an identity it cannot verify.
  // If Jilo is not connected yet the account opens unverified and the verification starts from the home screen instead.
  let verification: { iframeUrl: string | null; sessionId: string | null; matched: string[] } | null = null;
  if (jiloMissing().length === 0) {
    const begun = await beginVerification(user);
    if (!begun.ok) {
      deleteUser(user.id);                                     // nothing was opened
      return Response.json({ error: begun.error, stage: "verification" }, { status: begun.httpStatus });
    }
    user.onboardingSessionId = begun.sessionId ?? undefined;
    user.kycStatus = "IN_PROGRESS";
    verification = { iframeUrl: begun.iframeUrl, sessionId: begun.sessionId, matched: begun.matched };
  }
  await signIn(user.id);
  return Response.json({ ...snapshot(user), verification }, { status: 201 });
}
