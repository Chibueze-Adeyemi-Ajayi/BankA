"use client";

import type { SignedIn } from "@/lib/client";
import { naira, TIERS } from "@/lib/tiers";
import { InstallCard } from "@/components/InstallCard";
import { Avatar, Button, Icon, Pill } from "@/components/ui";

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return <div className="flex items-center justify-between py-2.5 text-[13.5px]"><span className="text-mute">{label}</span><span className={`font-semibold ${mono ? "font-mono" : ""}`}>{value}</span></div>;
}

export function Profile({ me, go, onSignOut, onCheck }: { me: SignedIn; go: (s: "upgrade") => void; onSignOut: () => void; onCheck: () => void }) {
  const tier = me.tier ? TIERS[me.tier] : null;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] scroll-quiet">
      <div className="flex flex-col items-center pt-6">
        <Avatar name={`${me.user.firstName} ${me.user.lastName}`} size={84} />
        <h1 className="mt-3 text-[22px] font-extrabold">{me.user.firstName} {me.user.lastName}</h1>
        <div className="text-[13px] text-mute">{me.user.email}</div>
      </div>

      <div className="mt-6 rounded-3xl bg-white p-5 shadow-[0_14px_30px_-20px_rgba(100,60,200,.45)]">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[15px] font-bold"><Icon name="shield" size={18} className="text-brand-600" />Identity verification</h2>
          {tier ? <Pill tone="green">Verified · {tier.name}</Pill> : <Pill tone="amber">Not verified</Pill>}
        </div>
        <div className="divide-y divide-brand-50">
          <Row label={me.user.idType} value={me.user.idMasked} mono />
          <Row label="Status" value={me.kyc.status.replace("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase())} />
          {tier && <Row label="Daily sending limit" value={naira(tier.dailyLimit)} />}
          {tier && <Row label="Balance limit" value={tier.maxBalance ? naira(tier.maxBalance) : "No limit"} />}
          {me.kyc.riskScore !== null && <Row label="Risk score (from Jilo)" value={`${me.kyc.riskScore}/100`} />}
        </div>
        <div className="mt-3 flex gap-2">
          {me.next && me.tier && <Button onClick={() => go("upgrade")}>Upgrade to {TIERS[me.next].name}</Button>}
          <Button variant="soft" onClick={onCheck} className="!w-auto shrink-0 px-4"><Icon name="refresh" size={18} /></Button>
        </div>
      </div>

      <div className="mt-4 rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-[15px] font-bold">Account</h2>
        <div className="divide-y divide-brand-50"><Row label="Account number" value={me.user.accountNumber} mono /><Row label="Phone" value={me.user.phone} /></div>
      </div>
      <div className="mt-4"><InstallCard /></div>
      <button onClick={onSignOut} className="mt-5 w-full rounded-2xl py-3 text-[14px] font-semibold text-rose-600">Sign out</button>
    </div>
  );
}
