"use client";

import { useState } from "react";
import type { SignedIn } from "@/lib/client";
import { naira, TIERS } from "@/lib/tiers";
import { WaveChart, Meter } from "@/components/charts";
import { Avatar, Icon, Pill } from "@/components/ui";
import { TxnRow } from "./Activity";

const CAT_ICON: Record<string, string> = { Health: "heart", Utilities: "bolt", Entertainment: "film" };
const CAT_TONE: Record<string, string> = { sky: "bg-sky-100 text-sky-600", violet: "bg-violet-100 text-violet-600", rose: "bg-rose-100 text-rose-500" };
const CAT_BAR: Record<string, string> = { sky: "#4cc2f1", violet: "#a87cfb", rose: "#fb7185" };

export function Home({ me, go }: { me: SignedIn; go: (s: "activity" | "profile" | "upgrade") => void }) {
  const [mode, setMode] = useState<"income" | "expense">("income");
  const values = mode === "income" ? me.series.income : me.series.expense;
  const tier = me.tier ? TIERS[me.tier] : null;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-[calc(7rem+env(safe-area-inset-bottom))] scroll-quiet">
      <div className="flex items-center justify-between px-5 pb-1 pt-2">
        <button onClick={() => go("profile")} className="flex items-center gap-3 text-left">
          <Avatar name={`${me.user.firstName} ${me.user.lastName}`} size={42} />
          <span><span className="block text-[12px] text-mute">Welcome back</span><span className="block text-[16px] font-bold leading-tight">{me.user.firstName} {me.user.lastName}</span></span>
        </button>
        {tier && <Pill tone="brand"><Icon name="shield" size={12} />{tier.name}</Pill>}
      </div>

      <div className="rise px-5 pt-6 text-center">
        <div className="text-[13px] text-mute">Total balance</div>
        <div className="mt-1 text-[42px] font-extrabold leading-none tracking-tight">{naira(me.balance, 2)}</div>
        <div className="mt-1 font-mono text-[12px] text-mute">BankA · {me.user.accountNumber}</div>
      </div>

      <div className="mx-5 mt-6 flex rounded-2xl bg-white/70 p-1.5 shadow-sm">
        {(["income", "expense"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`h-10 flex-1 rounded-xl text-[14px] font-semibold transition ${mode === m ? "bg-white text-ink shadow" : "text-mute"}`}>{m === "income" ? "Incomes" : "Expenses"}</button>
        ))}
      </div>
      <div className="px-3 pt-3"><WaveChart values={values} labels={me.series.months} mark={3} /></div>

      {tier && (
        <button onClick={() => go("upgrade")} className="mx-5 mt-2 block w-[calc(100%-2.5rem)] rounded-3xl bg-white p-4 text-left shadow-[0_12px_30px_-18px_rgba(100,60,200,.45)]">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold">Daily sending limit</span>
            <span className="flex items-center gap-1 text-[12px] font-semibold text-brand-700">{me.next ? "Upgrade" : "Top tier"}<Icon name="chevron" size={14} /></span>
          </div>
          <div className="mt-2"><Meter value={me.limits.sentToday} max={me.limits.daily} /></div>
          <div className="mt-2 flex justify-between text-[12px] text-mute"><span>{naira(me.limits.sentToday)} sent today</span><span>{naira(me.limits.daily)} limit</span></div>
        </button>
      )}

      <div className="scroll-quiet mt-4 flex gap-3 overflow-x-auto px-5 pb-1">
        {me.categories.map((c) => (
          <div key={c.name} className="w-[132px] shrink-0 rounded-3xl bg-white p-3.5 shadow-sm">
            <span className={`mb-5 grid h-9 w-9 place-items-center rounded-xl ${CAT_TONE[c.tone]}`}><Icon name={CAT_ICON[c.name]} size={18} /></span>
            <div className="mb-2 text-[13px] font-semibold">{c.name}</div>
            <Meter value={c.spent} max={100} tone={CAT_BAR[c.tone]} />
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between px-5">
        <h2 className="text-[17px] font-bold">Last transactions</h2>
        <button onClick={() => go("activity")} className="text-[13px] font-semibold text-brand-700">See all</button>
      </div>
      <div className="mt-2 space-y-1 px-5">{me.txns.slice(0, 4).map((t) => <TxnRow key={t.id} t={t} />)}</div>
    </div>
  );
}
