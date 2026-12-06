import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import type { Tier } from "./tiers";

/**
 * BankA's whole database: plain objects in memory, kept on globalThis so a hot reload does not wipe them. Restarting the
 * server starts over. There is no external database on purpose: the point of the app is to exercise Jilo's KYC.
 */
export type KycStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "EDD_REQUIRED" | "FAILED";

export interface Txn {
  id: string;
  kind: "in" | "out";
  name: string;
  amount: number;
  note: string;
  category: "Health" | "Utilities" | "Entertainment" | "Transfer" | "Salary";
  at: string;
}

export interface Upgrade {
  id: string;
  target: Tier;
  status: "AWAITING_DOCUMENTS" | "PENDING" | "APPROVED" | "REJECTED";
  startedAt: string;
  expiresAt?: string;
}

export interface User {
  id: string;
  email: string;
  phone: string;
  passwordHash: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  dob: string;
  idType: "BVN" | "NIN";
  idNo: string;
  accountNumber: string;
  balance: number;
  kycStatus: KycStatus;
  kycMessage?: string;
  tier: Tier | null;
  riskScore: number | null;
  onboardingSessionId?: string;
  upgrade?: Upgrade;
  txns: Txn[];
  createdAt: string;
}

export interface LogEntry {
  id: string;
  at: string;
  method: string;
  path: string;
  status: number;
  ms: number;
  request: unknown;
  response: unknown;
}

interface Store {
  users: Map<string, User>;
  sessions: Map<string, string>;
  log: LogEntry[];
}

const g = globalThis as unknown as { __banka?: Store };
function store(): Store {
  return (g.__banka ??= { users: new Map(), sessions: new Map(), log: [] });
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function checkPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const given = scryptSync(password, Buffer.from(salt, "hex"), 32);
  const known = Buffer.from(hash, "hex");
  return given.length === known.length && timingSafeEqual(given, known);
}

const daysAgo = (d: number, h = 10) => new Date(Date.now() - d * 86_400_000 - h * 3_600_000).toISOString();

/** A few old transactions so a new account does not look empty. */
function seedTxns(): Txn[] {
  return [
    { id: randomUUID(), kind: "out", name: "Olivia Jones", amount: 890, note: "Lunch", category: "Transfer", at: daysAgo(2) },
    { id: randomUUID(), kind: "in", name: "Liam Smith", amount: 2_678, note: "Refund", category: "Transfer", at: daysAgo(4) },
    { id: randomUUID(), kind: "in", name: "Michel Korner", amount: 75.65, note: "Split bill", category: "Transfer", at: daysAgo(7) },
    { id: randomUUID(), kind: "in", name: "Nick Tore", amount: 92, note: "Thanks", category: "Transfer", at: daysAgo(10) },
  ];
}

export interface NewUser {
  /** Only for the demo login, which stands in for a customer Jilo already holds under this id. */
  id?: string;
  email: string;
  phone: string;
  password: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  dob: string;
  idType: "BVN" | "NIN";
  idNo: string;
}

export function createUser(input: NewUser): User {
  const id = input.id ?? `banka-${randomUUID().slice(0, 8)}`;
  const user: User = {
    id,
    email: input.email.toLowerCase(),
    phone: input.phone,
    passwordHash: hashPassword(input.password),
    firstName: input.firstName,
    middleName: input.middleName,
    lastName: input.lastName,
    dob: input.dob,
    idType: input.idType,
    idNo: input.idNo,
    accountNumber: String(Math.floor(1_000_000_000 + Math.random() * 8_999_999_999)),
    balance: 85_430.5,
    kycStatus: "NOT_STARTED",
    tier: null,
    riskScore: null,
    txns: seedTxns(),
    createdAt: new Date().toISOString(),
  };
  store().users.set(id, user);
  return user;
}

/** Takes an account back out, for a sign-up that Jilo refused. */
export function deleteUser(id: string): void {
  const st = store();
  st.users.delete(id);
  for (const [token, uid] of st.sessions) if (uid === id) st.sessions.delete(token);
}

export function findByEmail(email: string): User | undefined {
  const e = email.toLowerCase();
  return [...store().users.values()].find((u) => u.email === e);
}

export function getUser(id: string): User | undefined {
  return store().users.get(id);
}

export function startSession(userId: string): string {
  const token = randomBytes(24).toString("hex");
  store().sessions.set(token, userId);
  return token;
}

export function userForToken(token: string | undefined): User | undefined {
  if (!token) return undefined;
  const id = store().sessions.get(token);
  return id ? store().users.get(id) : undefined;
}

export function endSession(token: string | undefined): void {
  if (token) store().sessions.delete(token);
}

export function sentToday(user: User, now = new Date()): number {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return user.txns.filter((t) => t.kind === "out" && new Date(t.at) >= start).reduce((sum, t) => sum + t.amount, 0);
}

export function addLog(entry: Omit<LogEntry, "id" | "at">): void {
  const s = store();
  s.log.unshift({ id: randomUUID(), at: new Date().toISOString(), ...entry });
  s.log.length = Math.min(s.log.length, 80);
}

export function readLog(): LogEntry[] {
  return store().log;
}

export function resetAll(): void {
  const s = store();
  s.users.clear();
  s.sessions.clear();
  s.log.length = 0;
}
