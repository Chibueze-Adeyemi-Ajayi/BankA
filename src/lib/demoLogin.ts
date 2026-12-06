import { randomUUID } from "node:crypto";
import type { NewUser } from "./db";

/** The id Jilo knows the customer by (the `user_id` column on the platform's customer record): letters, digits, dots, dashes, underscores. */
export const JILO_USER_ID = /^[A-Za-z0-9._-]{3,64}$/;

/**
 * A stand-in account for a customer that already exists in Jilo, so the tier upgrade can be tried without signing up again. It has no
 * usable password and a placeholder ID; Jilo, not BankA, is where the real details live.
 */
export function demoAccount(userId: unknown, name: unknown): NewUser | null {
  if (typeof userId !== "string" || !JILO_USER_ID.test(userId.trim())) return null;
  const id = userId.trim();
  const parts = (typeof name === "string" ? name.trim().slice(0, 80) : "").split(/\s+/).filter(Boolean);
  const firstName = parts[0] ?? "Demo";
  const lastName = parts.slice(1).join(" ") || "Customer";
  return {
    id, firstName, lastName, email: `${id.toLowerCase()}@demo.banka.test`, phone: "+2340000000000", password: randomUUID(),
    dob: "1990-01-01", idType: "NIN", idNo: "00000000000",
  };
}
