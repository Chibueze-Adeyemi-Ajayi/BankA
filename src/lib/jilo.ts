import { createHash } from "node:crypto";
import { addLog, type User } from "./db";
import { parseTier, type Tier } from "./tiers";

/**
 * Everything BankA says to Jilo Intelligence goes through here, from the server only: the secret key never reaches the
 * browser. Each call is also written to the in-memory log the "Jilo console" panel shows, so what BankA asked and what Jilo
 * answered can be read while testing.
 */
export function jiloConfig() {
  const env = process.env;
  const base = (env.JILO_BASE_URL || "https://sandbox.jilointelligence.com").replace(/\/+$/, "");
  const workflow = env.JILO_WORKFLOW_ID || "";
  return {
    base,
    key: env.JILO_API_KEY || "",
    workflow,
    tier2Workflow: env.JILO_TIER2_WORKFLOW_ID || workflow,
    tier3Workflow: env.JILO_TIER3_WORKFLOW_ID || workflow,
  };
}

/** The settings still to be filled in `.env.local`, by name. */
export function jiloMissing(): string[] {
  const c = jiloConfig();
  const out: string[] = [];
  if (!c.key) out.push("JILO_API_KEY");
  if (!c.workflow) out.push("JILO_WORKFLOW_ID");
  return out;
}

export interface JiloResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T | null;
  message: string;
}

function redact(body: unknown): unknown {
  if (!body || typeof body !== "object") return body;
  const copy = JSON.parse(JSON.stringify(body)) as Record<string, unknown>;
  const applicant = copy.applicant as Record<string, unknown> | undefined;
  if (applicant && typeof applicant.id_no === "string") applicant.id_no = `•••••••${applicant.id_no.slice(-4)}`;
  return copy;
}

function shorten(value: unknown): unknown {
  const text = JSON.stringify(value) ?? "";
  return text.length > 6000 ? `${text.slice(0, 6000)}…` : value;
}

export async function jilo<T = Record<string, unknown>>(
  method: "GET" | "POST",
  path: string,
  opts: { body?: unknown; query?: Record<string, string | number> } = {},
): Promise<JiloResult<T>> {
  const c = jiloConfig();
  const qs = opts.query ? `?${new URLSearchParams(Object.entries(opts.query).map(([k, v]) => [k, String(v)])).toString()}` : "";
  const started = Date.now();
  let status = 0;
  let json: unknown = null;
  let message = "";
  try {
    const res = await fetch(`${c.base}${path}${qs}`, {
      method,
      headers: { "X-API-Key": c.key, "Content-Type": "application/json", Accept: "application/json" },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    status = res.status;
    const text = await res.text();
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text.slice(0, 300) };
    }
  } catch (e) {
    message = e instanceof Error ? e.message : "Could not reach Jilo.";
  }
  const ms = Date.now() - started;

  // Most answers are { success, msg, data }; a few documented examples show the data object on its own. Take either.
  let data: T | null = null;
  let ok = status >= 200 && status < 300;
  if (json && typeof json === "object" && "success" in (json as object)) {
    const env = json as { success?: boolean; msg?: string; data?: T };
    ok = ok && env.success !== false;
    data = env.data ?? null;
    message = env.msg && env.msg !== "success" ? env.msg : message;
  } else if (json && typeof json === "object") {
    data = json as T;
    const j = json as { message?: string; msg?: string; error?: string };
    message = j.message || j.msg || j.error || message;
  }
  if (!ok && !message) message = status === 401 || status === 403 ? "Jilo refused the API key." : `Jilo answered ${status || "nothing"}.`;

  addLog({ method, path: `${path}${qs}`, status, ms, request: redact(opts.body), response: shorten(json ?? { error: message }) });
  return { ok, status, data, message };
}

// ---- the calls BankA makes ----

export function toE164(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("234")) return `+${digits}`;
  if (digits.startsWith("0")) return `+234${digits.slice(1)}`;
  return `+234${digits}`;
}

export interface StepResult {
  action?: string;
  status?: string;
  field_results?: Record<string, string>;
}

export interface Directive {
  status?: string;
  session_id?: string;
  action?: string;
  iframe_url?: string;
  error_reason?: string;
  final_status?: string;
  step_results?: StepResult[];
}

/** POST /api/v1/kyc/onboarding/initiate: opens the Tier 1 verification and returns the first hosted step. */
export function startOnboarding(user: User) {
  const c = jiloConfig();
  return jilo<Directive>("POST", "/api/v1/kyc/onboarding/initiate", {
    body: {
      workflow_id: c.workflow,
      user_id: user.id,
      applicant: {
        first_name: user.firstName,
        ...(user.middleName ? { middle_name: user.middleName } : {}),
        last_name: user.lastName,
        date_of_birth: user.dob,
        id_type: user.idType,
        id_no: user.idNo,
        phone_number: toE164(user.phone),
        email: user.email,
      },
      device: { fingerprint: createHash("sha256").update(user.id).digest("hex").slice(0, 32) },
    },
  });
}

export interface CustomerRow {
  user_id: string;
  latest_status?: string;
  latest_risk_score?: number | null;
  tier?: string | null;
}

/** GET /api/v1/kyc/customers/search: where the customer stands (status, tier, risk) as Jilo records it. */
export async function readCustomer(userId: string): Promise<{ row: CustomerRow | null; message: string; ok: boolean }> {
  const r = await jilo<{ content?: CustomerRow[] }>("GET", "/api/v1/kyc/customers/search", { query: { q: userId, size: 5 } });
  const row = r.data?.content?.find((x) => x.user_id === userId) ?? null;
  return { row, message: r.message, ok: r.ok };
}

export interface UpgradeStart {
  upgrade_id?: string;
  status?: string;
  iframe_url?: string;
  expires_at?: string;
  steps?: { key: string; kind: string; label: string }[];
}

/** POST /api/v1/kyc/tier-upgrades/sessions: starts an upgrade and returns the page to show the customer. */
export function startUpgrade(user: User, target: Tier) {
  const c = jiloConfig();
  return jilo<UpgradeStart>("POST", "/api/v1/kyc/tier-upgrades/sessions", {
    body: { user_id: user.id, workflow_id: target === "TIER_3" ? c.tier3Workflow : c.tier2Workflow, target_tier: target },
  });
}

export interface UpgradeStatus {
  upgrade_id?: string;
  status?: string;
  target_tier?: string;
  link_used?: boolean;
}

/** GET /api/v1/kyc/tier-upgrades/sessions/{id}: where one upgrade stands. */
export function readUpgrade(upgradeId: string) {
  return jilo<UpgradeStatus>("GET", `/api/v1/kyc/tier-upgrades/sessions/${encodeURIComponent(upgradeId)}`);
}

export { parseTier };
