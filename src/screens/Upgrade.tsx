"use client";

import type { SignedIn } from "@/lib/client";
import { naira, TIER_ORDER, TIERS, type Tier } from "@/lib/tiers";
import { Button, Icon, Notice, Pill, Spinner, TopBar } from "@/components/ui";

const STAGES = ["Documents sent", "Under review", "Approved"] as const;

export function Upgrade({ me, busy, onBack, onStart, onCheck }: {
  me: SignedIn; busy: boolean; onBack: () => void; onStart: (t: Tier) => void; onCheck: () => void;
}) {
  const up = me.upgrade;
  const pending = up?.status === "PENDING";
  const rejected = up?.status === "REJECTED";
  const stage = pending ? 1 : 0;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TopBar onBack={onBack} title="Upgrade your account" />
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 pb-8 scroll-quiet">
        <p className="px-1 text-[13px] leading-relaxed text-mute">Each tier raises how much you can send and hold. Jilo checks what you give us, and an officer at the bank confirms it.</p>

        {pending && up && (
          <div className="rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 p-5 text-white shadow-[0_20px_40px_-18px_rgba(124,62,232,.7)]">
            <div className="flex items-center gap-2 text-[15px] font-bold"><Spinner size={16} />Your {TIERS[up.target].name} upgrade is under review</div>
            <p className="mt-1 text-[12.5px] text-white/80">We will move you up as soon as it is approved. You can keep using your account.</p>
            <ol className="mt-4 flex items-center">
              {STAGES.map((s, i) => (
                <li key={s} className="flex flex-1 items-center last:flex-none">
                  <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${i <= stage ? "bg-white text-brand-700" : "bg-white/25 text-white"}`}>{i < stage ? <Icon name="check" size={13} stroke={3} /> : i + 1}</span>
                  {i < STAGES.length - 1 && <span className={`mx-1 h-0.5 flex-1 rounded ${i < stage ? "bg-white" : "bg-white/25"}`} />}
                </li>
              ))}
            </ol>
            <div className="mt-1.5 flex justify-between text-[10.5px] text-white/75">{STAGES.map((s) => <span key={s}>{s}</span>)}</div>
            <button onClick={onCheck} className="mt-4 flex items-center gap-1.5 text-[12.5px] font-semibold text-white underline"><Icon name="refresh" size={14} />Check status</button>
          </div>
        )}
        {rejected && up && <Notice tone="error">Your {TIERS[up.target].name} upgrade was not approved. You can send new documents and try again.</Notice>}

        {TIER_ORDER.map((t) => {
          const info = TIERS[t];
          const current = me.tier === t;
          const done = me.tier !== null && info.n < TIERS[me.tier].n;
          const next = me.next === t;
          return (
            <div key={t} className={`rounded-3xl bg-white p-4 shadow-sm ${current ? "ring-2 ring-brand-400" : ""} ${!current && !done && !next ? "opacity-70" : ""}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`grid h-11 w-11 place-items-center rounded-2xl text-[16px] font-extrabold ${current || done ? "bg-gradient-to-br from-brand-400 to-brand-700 text-white" : "bg-brand-100 text-brand-700"}`}>{info.n}</span>
                  <div><div className="text-[15px] font-bold">{info.name}</div><div className="text-[12px] text-mute">{info.blurb}</div></div>
                </div>
                {current ? <Pill tone="green">Your tier</Pill> : done ? <Pill tone="gray">Done</Pill> : next ? <Pill tone="brand">Next</Pill> : <Icon name="lock" size={18} className="text-mute" />}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                <div className="rounded-xl bg-brand-50 p-2.5"><div className="text-mute">Send per day</div><div className="text-[14px] font-bold">{naira(info.dailyLimit)}</div></div>
                <div className="rounded-xl bg-brand-50 p-2.5"><div className="text-mute">Hold up to</div><div className="text-[14px] font-bold">{info.maxBalance ? naira(info.maxBalance) : "No limit"}</div></div>
              </div>
              <div className="mt-2.5 flex items-start gap-2 text-[12px] text-mute"><Icon name="shield" size={14} className="mt-0.5 shrink-0" />{info.asks}</div>
              {next && !pending && me.tier && <div className="mt-3"><Button busy={busy} onClick={() => onStart(t)}>{rejected ? "Try again" : `Upgrade to ${info.name}`}</Button></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
