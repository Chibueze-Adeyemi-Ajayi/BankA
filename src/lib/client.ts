import type { Snapshot } from "./view";

export type SignedIn = Snapshot & { signedIn: true };
export type SignedOut = { signedIn: false; config: { missing: string[]; ready: boolean; devConsole: boolean } };
export type Me = SignedIn | SignedOut;

/** What BankA's server says about the verification it just opened for a new account. */
export interface Verification {
  iframeUrl: string | null;
  sessionId: string | null;
  matched: string[];
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public needsUpgrade = false, public stage?: string) {
    super(message);
  }
}

/** One call to BankA's own server. Throws ApiError with the server's plain message. */
export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(path, {
    method: init?.method ?? (init?.body === undefined ? "GET" : "POST"),
    headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; needsUpgrade?: boolean; stage?: string };
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong. Try again.", res.status, !!data.needsUpgrade, data.stage);
  return data as T;
}
