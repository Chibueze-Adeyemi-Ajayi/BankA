"use client";

import { useState } from "react";
import { api, ApiError, type SignedIn } from "@/lib/client";
import { naira, TIERS } from "@/lib/tiers";
import { Meter } from "@/components/charts";
import { useDialog } from "@/components/Dialog";
import { Avatar, Button, TopBar } from "@/components/ui";

const PEOPLE = ["Olivia Jones", "Liam Smith", "Michel Korner", "Nick Tore", "Amaka Eze", "Tunde Bello"];
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];

export function Send({ me, onBack, onSent, onSnapshot, go }: {
  me: SignedIn; onBack: () => void; onSent: (name: string, amount: number) => void; onSnapshot: (s: SignedIn) => void; go: (s: "upgrade") => void;
}) {
  const [to, setTo] = useState(PEOPLE[0]);
  const [digits, setDigits] = useState("");
  const [note, setNote] = useState("");
  const dialog = useDialog();
  const [busy, setBusy] = useState(false);
  const amount = digits === "" || digits === "." ? 0 : Number(digits);
  const tier = me.tier ? TIERS[me.tier] : null;

  const press = (k: string) => {
    if (k === "⌫") return setDigits((d) => d.slice(0, -1));
    if (k === "." && (digits.includes(".") || digits === "")) return;
    if (digits.includes(".") && digits.split(".")[1].length >= 2) return;
    if (digits.replace(".", "").length >= 9) return;
    setDigits((d) => (d === "0" && k !== "." ? k : d + k));
  };

  const send = async () => {
    setBusy(true);
    try {
      const snap = await api<Omit<SignedIn, "signedIn">>("/api/bank/transfer", { body: { toName: to, amount, note } });
      onSnapshot({ signedIn: true, ...snap });
      onSent(to, amount);
    } catch (e) {
      const upgrade = e instanceof ApiError && e.needsUpgrade;
      dialog.show({
        tone: upgrade ? "warning" : "error",
        title: upgrade ? (me.tier ? "Limit reached" : "Verify your identity") : "Could not send",
        message: e instanceof Error ? e.message : "Please try again.",
        primary: upgrade ? { label: me.tier ? "Upgrade my account" : "Verify my identity", onClick: () => go("upgrade") } : { label: "OK" },
        secondary: upgrade ? { label: "Not now" } : undefined,
      });
    } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TopBar onBack={onBack} title="Send money" />
      <div className="min-h-0 flex-1 overflow-y-auto scroll-quiet">
        <div className="scroll-quiet flex gap-3 overflow-x-auto px-5 pb-3 pt-1">
          {PEOPLE.map((p) => (
            <button key={p} onClick={() => setTo(p)} className={`flex w-[74px] shrink-0 flex-col items-center gap-1.5 rounded-2xl p-2 transition ${to === p ? "bg-white shadow-md ring-2 ring-brand-300" : "opacity-80"}`}>
              <Avatar name={p} size={46} /><span className="w-full truncate text-center text-[11.5px] font-medium">{p.split(" ")[0]}</span>
            </button>
          ))}
        </div>
        <div className="px-5 text-center">
          <div className="text-[12.5px] text-mute">Sending to <b className="text-ink">{to}</b></div>
          <div className={`mt-2 text-[46px] font-extrabold leading-none tracking-tight ${amount ? "text-ink" : "text-brand-200"}`}>₦{digits === "" ? "0" : Number(digits.split(".")[0]).toLocaleString("en-NG") + (digits.includes(".") ? "." + digits.split(".")[1] : "")}</div>
          {tier && (
            <div className="mx-auto mt-4 max-w-[270px]">
              <Meter value={me.limits.sentToday + amount} max={me.limits.daily} tone={me.limits.sentToday + amount > me.limits.daily ? "#fb7185" : "#8f57f5"} />
              <div className="mt-1.5 text-[11.5px] text-mute">{tier.name} · {naira(me.limits.left)} left to send today</div>
            </div>
          )}
        </div>
        <div className="px-5 pt-3"><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={60} placeholder="Add a note (optional)" className="h-11 w-full rounded-2xl bg-white/80 px-4 text-center text-[16px] outline-none placeholder:text-slate-300" /></div>
        <div className="grid grid-cols-3 gap-1.5 px-8 pt-4">
          {KEYS.map((k) => <button key={k} onClick={() => press(k)} className="h-12 rounded-2xl text-[22px] font-semibold transition active:bg-white/80">{k}</button>)}
        </div>
      </div>
      <div className="p-5 pt-2"><Button busy={busy} onClick={send} disabled={amount <= 0}>Send {amount > 0 ? naira(amount, amount % 1 ? 2 : 0) : ""}</Button></div>
    </div>
  );
}
