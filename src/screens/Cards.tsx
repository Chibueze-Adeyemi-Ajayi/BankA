"use client";

import { useState } from "react";
import { api, ApiError, type SignedIn } from "@/lib/client";
import { naira } from "@/lib/tiers";
import { useDialog } from "@/components/Dialog";
import { Icon, TopBar } from "@/components/ui";
import { TxnRow } from "./Activity";

const TONES: Record<string, string> = {
  purple: "from-[#b57bff] via-[#9a5cf5] to-[#7c3ee8]",
  teal: "from-[#5fd3c4] via-[#38b2a3] to-[#2a8f9b]",
};

export function Cards({ me, onSnapshot, go }: { me: SignedIn; onSnapshot: (s: SignedIn) => void; go: (s: "upgrade") => void }) {
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col pb-24">
      <TopBar title="My cards" right={<button onClick={() => setAdding(true)} aria-label="Add money" className="grid h-9 w-9 place-items-center rounded-full bg-white/70 text-brand-700 shadow-sm"><Icon name="plus" size={20} /></button>} />
      <div
        className="scroll-quiet flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 pt-3"
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / 300))}
      >
        {me.cards.map((c) => (
          <div key={c.id} className={`relative h-[190px] w-[300px] shrink-0 snap-center overflow-hidden rounded-[26px] bg-gradient-to-br p-5 text-white shadow-[0_24px_40px_-18px_rgba(124,62,232,.7)] ${TONES[c.tone]}`}>
            <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
            <div className="relative flex items-center justify-between">
              <span className="h-8 w-11 rounded-md bg-white/85" />
              <Icon name="wifi" size={22} className="rotate-90 opacity-90" />
            </div>
            <div className="relative mt-9 font-mono text-[17px] tracking-[.18em]">{c.number}</div>
            <div className="relative mt-5 flex items-end justify-between">
              <div><div className="text-[10px] uppercase opacity-70">{c.brand}</div><div className="text-[13px] font-semibold">{me.user.firstName} {me.user.lastName}</div></div>
              <div className="flex items-center"><span className="h-7 w-7 rounded-full bg-rose-400/90" /><span className="-ml-3 h-7 w-7 rounded-full bg-amber-300/90" /></div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-1.5 py-2">{me.cards.map((c, i) => <span key={c.id} className={`h-1.5 rounded-full transition-all ${i === active ? "w-4 bg-brand-500" : "w-1.5 bg-brand-200"}`} />)}</div>
      <div className="min-h-0 flex-1 rounded-t-[32px] bg-white px-5 pt-3 shadow-[0_-20px_40px_-30px_rgba(100,60,200,.4)]">
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-brand-100" />
        <h2 className="mb-1 text-[17px] font-bold">Last transactions</h2>
        <div className="scroll-quiet h-full overflow-y-auto pb-6">{me.txns.slice(0, 12).map((t) => <TxnRow key={t.id} t={t} />)}</div>
      </div>
      {adding && <AddMoney me={me} onClose={() => setAdding(false)} onSnapshot={onSnapshot} go={go} />}
    </div>
  );
}

function AddMoney({ me, onClose, onSnapshot, go }: { me: SignedIn; onClose: () => void; onSnapshot: (s: SignedIn) => void; go: (s: "upgrade") => void }) {
  const dialog = useDialog();
  const [busy, setBusy] = useState<number | null>(null);
  const add = async (amount: number) => {
    setBusy(amount);
    try { onSnapshot({ signedIn: true, ...(await api<Omit<SignedIn, "signedIn">>("/api/bank/topup", { body: { amount } })) }); onClose(); }
    catch (e) {
      const upgrade = e instanceof ApiError && e.needsUpgrade;
      onClose();
      dialog.show({
        tone: upgrade ? "warning" : "error", title: upgrade ? "Balance limit reached" : "Could not add money",
        message: e instanceof Error ? e.message : "Please try again.",
        primary: upgrade ? { label: "See how to upgrade", onClick: () => go("upgrade") } : { label: "OK" }, secondary: upgrade ? { label: "Not now" } : undefined,
      });
    }
    finally { setBusy(null); }
  };
  return (
    <div className="absolute inset-0 z-30 flex items-end bg-[#1c1633]/40 backdrop-blur-[2px]" onClick={onClose}>
      <div className="sheet-in w-full rounded-t-[32px] bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-brand-100" />
        <h3 className="text-[19px] font-extrabold">Add money</h3>
        <p className="mb-4 text-[13px] text-mute">Balance {naira(me.balance, 2)}{me.limits.maxBalance ? ` · your account can hold up to ${naira(me.limits.maxBalance)}` : ""}</p>
        <div className="grid grid-cols-3 gap-2.5">
          {[10_000, 50_000, 200_000].map((a) => (
            <button key={a} disabled={busy !== null} onClick={() => add(a)} className="h-14 rounded-2xl bg-brand-50 text-[14px] font-bold text-brand-800 transition hover:bg-brand-100 disabled:opacity-50">{busy === a ? "…" : naira(a)}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
