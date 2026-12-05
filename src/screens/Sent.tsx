"use client";

import { naira } from "@/lib/tiers";
import { SentIllustration } from "@/components/Illustration";
import { Button, Icon } from "@/components/ui";

export function Sent({ name, amount, onDone }: { name: string; amount: number; onDone: () => void }) {
  return (
    <div className="relative flex flex-1 flex-col items-center overflow-hidden bg-gradient-to-b from-brand-400 via-brand-500 to-brand-600 px-8 pb-8 pt-4 text-white">
      <button onClick={onDone} aria-label="Close" className="ml-auto grid h-9 w-9 place-items-center rounded-full bg-white/15"><Icon name="close" size={18} /></button>
      <div className="pop mt-2"><SentIllustration /></div>
      <h1 className="rise mt-3 text-center text-[30px] font-extrabold leading-tight">Money was<br />successfully sent</h1>
      <p className="mt-3 text-center text-[15px] text-white/85">{naira(amount, amount % 1 ? 2 : 0)} is on its way to <b>{name}</b>.</p>
      <div className="mt-auto w-full"><Button variant="light" onClick={onDone}>Done</Button></div>
    </div>
  );
}
