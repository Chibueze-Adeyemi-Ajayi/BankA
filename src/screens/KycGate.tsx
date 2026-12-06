"use client";

import type { SignedIn } from "@/lib/client";
import { Button, Icon } from "@/components/ui";

const STEPS = [
  ["shield", "We check your BVN or NIN", "Your name, date of birth and phone must match the national record."],
  ["camera", "A quick face check", "Look at your camera and follow the prompts. It takes about 30 seconds."],
  ["bolt", "Your account opens", "You start on Tier 1 and can upgrade whenever you like."],
] as const;

/** Shown until Jilo has verified the customer: the account exists, but nothing can be sent yet. */
export function KycGate({ me, busy, onStart, onCheck, onSignOut, onSkip }: {
  me: SignedIn; busy: boolean; onStart: () => void; onCheck: () => void; onSignOut: () => void;
  /** Test shortcut, only given while the dev console is on: skip the review and go to Tier 1. */
  onSkip?: () => void;
}) {
  const s = me.kyc.status;
  const review = s === "EDD_REQUIRED";
  const failed = s === "FAILED";
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-6 pt-4 scroll-quiet">
      <div className="mx-auto mt-2 grid h-24 w-24 place-items-center rounded-[32px] bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-[0_20px_40px_-14px_rgba(124,62,232,.7)]">
        <Icon name={review ? "clock" : "shield"} size={42} stroke={1.7} />
      </div>
      <h1 className="rise mt-6 text-center text-[27px] font-extrabold leading-tight tracking-tight">
        {review ? "We are reviewing your details" : failed ? "Let's try that again" : `Hi ${me.user.firstName}, let's verify you`}
      </h1>
      <p className="mt-2 text-center text-[14px] leading-relaxed text-mute">
        {review ? "Your verification needs a quick look from the bank. This usually takes a short while."
          : failed ? "We could not confirm your identity. Check that your details match your ID, then start again."
          : "Banks must know who they are serving. It takes about two minutes, and you only do it once."}
      </p>
      {!review && (
        <ol className="mt-6 space-y-3">
          {STEPS.map(([icon, title, text], i) => (
            <li key={title} className="flex gap-3 rounded-2xl bg-white/80 p-3.5 shadow-sm">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700"><Icon name={icon} size={20} /></span>
              <div><div className="text-[14px] font-semibold">{i + 1}. {title}</div><div className="text-[12.5px] leading-snug text-mute">{text}</div></div>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-auto space-y-2 pt-6">
        {review ? <Button busy={busy} onClick={onCheck} variant="soft">Check again</Button>
          : <Button busy={busy} onClick={onStart}>{s === "IN_PROGRESS" ? "Continue verification" : failed ? "Try again" : "Start verification"}</Button>}
        {onSkip && <button onClick={onSkip} className="w-full rounded-2xl border border-dashed border-brand-300 py-2.5 text-[13px] font-semibold text-brand-700">Test shortcut: mark me verified (Tier 1)</button>}
        <button onClick={onSignOut} className="w-full py-2 text-[13px] font-semibold text-mute">Sign out</button>
        <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-mute"><Icon name="lock" size={12} />Secured and checked by Jilo Intelligence</p>
      </div>
    </div>
  );
}
