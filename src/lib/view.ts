import { sentToday, type User } from "./db";
import { devConsoleEnabled } from "./devAccess";
import { jiloMissing } from "./jilo";
import { nextTier, TIERS } from "./tiers";

/** Small deterministic numbers from the user id, so the charts look the same every time for one person. */
function seeded(id: string): () => number {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
}

const MONTHS = ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"];

/** Everything the screens need about one signed-in customer, in one answer. Never carries the password hash or the full ID number. */
export function snapshot(user: User) {
  const rnd = seeded(user.id);
  const income = MONTHS.map(() => Math.round(40 + rnd() * 60));
  const expense = MONTHS.map(() => Math.round(25 + rnd() * 55));
  const tier = user.tier;
  const limit = tier ? TIERS[tier].dailyLimit : 0;
  const sent = sentToday(user);
  const digits = user.accountNumber;
  const next = nextTier(tier);
  return {
    user: {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      accountNumber: user.accountNumber,
      idType: user.idType,
      idMasked: `•••••••${user.idNo.slice(-4)}`,
    },
    balance: user.balance,
    tier,
    next,
    limits: { daily: limit, sentToday: sent, left: Math.max(0, limit - sent), maxBalance: tier ? TIERS[tier].maxBalance : null },
    kyc: { status: user.kycStatus, message: user.kycMessage ?? null, riskScore: user.riskScore },
    upgrade: user.upgrade ?? null,
    txns: user.txns.slice(0, 40),
    cards: [
      { id: "c1", brand: "BankA Debit", number: `3482 8384 ${digits.slice(0, 4)} ${digits.slice(4, 8)}`, expiry: "08/29", tone: "purple" },
      { id: "c2", brand: "BankA Virtual", number: `5127 4410 ${digits.slice(2, 6)} ${digits.slice(6, 10)}`, expiry: "11/28", tone: "teal" },
    ],
    series: { months: MONTHS, income, expense },
    categories: [
      { name: "Health", spent: Math.round(20 + rnd() * 60), tone: "sky" },
      { name: "Utilities", spent: Math.round(30 + rnd() * 60), tone: "violet" },
      { name: "Entertainment", spent: Math.round(15 + rnd() * 70), tone: "rose" },
    ],
    config: { missing: jiloMissing(), ready: jiloMissing().length === 0, devConsole: devConsoleEnabled() },
  };
}

export type Snapshot = ReturnType<typeof snapshot>;
