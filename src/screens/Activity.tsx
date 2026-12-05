"use client";

import { useState } from "react";
import type { SignedIn } from "@/lib/client";
import type { Txn } from "@/lib/db";
import { naira } from "@/lib/tiers";
import { Avatar, TopBar } from "@/components/ui";

export function TxnRow({ t }: { t: Txn }) {
  const when = new Date(t.at).toLocaleString("en-NG", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <div className="flex items-center gap-3 py-2.5">
      <Avatar name={t.name} />
      <div className="min-w-0 flex-1"><div className="truncate text-[14.5px] font-semibold">{t.name}</div><div className="text-[12px] text-mute">{when}</div></div>
      <div className={`text-[14.5px] font-bold ${t.kind === "out" ? "text-ink" : "text-emerald-600"}`}>{t.kind === "out" ? "−" : "+"}{naira(t.amount, 2)}</div>
    </div>
  );
}

export function Activity({ me }: { me: SignedIn }) {
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const rows = me.txns.filter((t) => filter === "all" || t.kind === filter);
  return (
    <div className="flex min-h-0 flex-1 flex-col pb-24">
      <TopBar title="Activity" />
      <div className="mx-5 mb-2 flex rounded-2xl bg-white/70 p-1.5 shadow-sm">
        {([["all", "All"], ["in", "Money in"], ["out", "Money out"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`h-9 flex-1 rounded-xl text-[13px] font-semibold transition ${filter === k ? "bg-white text-ink shadow" : "text-mute"}`}>{l}</button>
        ))}
      </div>
      <div className="scroll-quiet min-h-0 flex-1 divide-y divide-brand-50 overflow-y-auto px-5">
        {rows.map((t) => <TxnRow key={t.id} t={t} />)}
        {rows.length === 0 && <p className="py-16 text-center text-[13px] text-mute">Nothing here yet.</p>}
      </div>
    </div>
  );
}
