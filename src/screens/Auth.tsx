"use client";

import { useState } from "react";
import { api, ApiError, type Me, type Verification } from "@/lib/client";
import { useDialog } from "@/components/Dialog";
import { InstallCard } from "@/components/InstallCard";
import { Button, Field, Icon, inputCls, TopBar } from "@/components/ui";

type Mode = "welcome" | "signup" | "login" | "demo";

export function Auth({ missing, demo, onIn }: { missing: string[]; demo?: boolean; onIn: (me: Me, verification?: Verification | null) => void }) {
  const [mode, setMode] = useState<Mode>("welcome");
  if (mode === "welcome") return <Welcome missing={missing} demo={!!demo} go={setMode} />;
  if (mode === "demo") return <DemoLogin back={() => setMode("welcome")} onIn={onIn} />;
  return mode === "signup" ? <Signup back={() => setMode("welcome")} onIn={onIn} /> : <Login back={() => setMode("welcome")} onIn={onIn} />;
}

function Welcome({ missing, demo, go }: { missing: string[]; demo: boolean; go: (m: Mode) => void }) {
  const dialog = useDialog();
  const create = () => {
    if (missing.length === 0) return go("signup");
    dialog.show({
      tone: "warning", title: "Jilo is not connected yet",
      message: `Your identity cannot be verified until ${missing.join(" and ")} is set in .env.local and the app is restarted. You can still open an account and verify later.`,
      primary: { label: "Open an account anyway", onClick: () => go("signup") }, secondary: { label: "Not now" },
    });
  };
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-gradient-to-b from-brand-500 via-brand-600 to-brand-800 px-7 pb-8 pt-10 text-white">
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10" />
      <div className="absolute -left-20 bottom-40 h-56 w-56 rounded-full bg-white/10" />
      <div className="relative flex items-center gap-2.5">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white text-[18px] font-black text-brand-700">A</span>
        <span className="text-[22px] font-bold tracking-tight">BankA</span>
      </div>
      <div className="relative mt-auto">
        <div className="rise mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-medium backdrop-blur"><Icon name="shield" size={14} />Verified with Jilo Intelligence</div>
        <h1 className="rise text-[38px] font-extrabold leading-[1.05] tracking-tight">Money that<br />moves with you.</h1>
        <p className="rise mt-4 max-w-[290px] text-[15px] leading-relaxed text-white/80">Open an account in minutes. Prove who you are once, and unlock higher limits as you go.</p>
        <div className="mt-5"><InstallCard onDark dismissible /></div>
        <div className="mt-7 space-y-3">
          <Button variant="light" onClick={create}>Create account</Button>
          <button onClick={() => go("login")} className="h-12 w-full rounded-2xl border border-white/40 text-[15px] font-semibold text-white transition hover:bg-white/10">Sign in</button>
          {demo && <button onClick={() => go("demo")} className="w-full py-2 text-[13px] font-semibold text-white/80 underline">Demo login (skip verification)</button>}
        </div>
      </div>
    </div>
  );
}

function Login({ back, onIn }: { back: () => void; onIn: (me: Me) => void }) {
  const dialog = useDialog();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { onIn({ signedIn: true, ...(await api<Omit<Extract<Me, { signedIn: true }>, "signedIn">>("/api/auth/login", { body: { email, password } })) }); }
    catch (e) { dialog.show({ tone: "error", title: "Could not sign in", message: e instanceof Error ? e.message : "Please try again.", primary: { label: "Try again" } }); }
    finally { setBusy(false); }
  };
  return (
    <div className="flex flex-1 flex-col">
      <TopBar onBack={back} title="Sign in" />
      <div className="flex-1 space-y-4 px-6 pt-4">
        <h2 className="text-[26px] font-extrabold tracking-tight">Welcome back</h2>
        <Field label="Email"><input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@example.com" /></Field>
        <Field label="Password"><input className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" placeholder="••••••••" onKeyDown={(e) => { if (e.key === "Enter") void submit(); }} /></Field>
      </div>
      <div className="p-6"><Button busy={busy} onClick={submit} disabled={!email || !password}>Sign in</Button></div>
    </div>
  );
}

/** Test shortcut: sign in as a customer that already exists in Jilo, by the id on the platform's customer record, and go to the dashboard. */
function DemoLogin({ back, onIn }: { back: () => void; onIn: (me: Me) => void }) {
  const dialog = useDialog();
  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { onIn({ signedIn: true, ...(await api<Omit<Extract<Me, { signedIn: true }>, "signedIn">>("/api/dev/demo-login", { body: { userId, name } })) }); }
    catch (e) { dialog.show({ tone: "error", title: "Could not sign in", message: e instanceof Error ? e.message : "Please try again.", primary: { label: "OK" } }); }
    finally { setBusy(false); }
  };
  return (
    <div className="flex flex-1 flex-col">
      <TopBar onBack={back} title="Demo login" />
      <div className="flex-1 space-y-4 px-6 pt-4">
        <h2 className="text-[26px] font-extrabold tracking-tight">Open the dashboard</h2>
        <p className="text-[13px] leading-relaxed text-mute">For testing. Enter the customer id from the platform (the user id on the customer record). You go straight to the dashboard on Tier 1, where Upgrade starts the tier upgrade for that customer.</p>
        <Field label="Customer id (user id in Jilo)"><input className={inputCls} value={userId} onChange={(e) => setUserId(e.target.value)} autoCapitalize="none" autoCorrect="off" placeholder="banka-1a2b3c4d" /></Field>
        <Field label="Name (optional)"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Obi" /></Field>
      </div>
      <div className="p-6"><Button busy={busy} onClick={submit} disabled={userId.trim().length < 3}>Go to dashboard</Button></div>
    </div>
  );
}

const SAMPLE = { firstName: "Isaac", middleName: "", lastName: "Thompson", phone: "+2348012345678", dob: "2000-06-28", idType: "BVN" as const, idNo: "22222222222" };

function Signup({ back, onIn }: { back: () => void; onIn: (me: Me, verification?: Verification | null) => void }) {
  const dialog = useDialog();
  const [f, setF] = useState({ firstName: "", middleName: "", lastName: "", email: "", phone: "", password: "", dob: "", idType: "BVN" as "BVN" | "NIN", idNo: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = async () => {
    setBusy(true);
    // The account is checked against Jilo as it is created, so the customer waits here and is told plainly what is happening.
    dialog.busy("Verifying you with Jilo", `Checking your details against your ${f.idType} record. This takes a few seconds.`);
    try {
      const r = await api<Omit<Extract<Me, { signedIn: true }>, "signedIn"> & { verification: Verification | null }>("/api/auth/signup", { body: f });
      dialog.close();
      const { verification, ...snapshot } = r;
      onIn({ signedIn: true, ...snapshot }, verification);
    } catch (e) {
      const refused = e instanceof ApiError && e.stage === "verification";
      dialog.show({
        tone: "error",
        title: refused ? "We could not verify you" : "Check your details",
        message: e instanceof Error ? e.message : "Could not create the account.",
        primary: { label: refused ? "Check my details" : "OK" },
      });
    } finally { setBusy(false); }
  };
  const fill = () => setF((p) => ({ ...p, ...SAMPLE, email: `isaac.${Math.floor(Math.random() * 9000 + 1000)}@example.com`, password: "password123" }));
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TopBar onBack={back} title="Create account" />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-4 pt-2 scroll-quiet">
        <div>
          <h2 className="text-[24px] font-extrabold tracking-tight">Tell us about you</h2>
          <p className="mt-1 text-[13px] text-mute">Use your name exactly as it appears on your ID. We check it against the national record.</p>
        </div>
        <button onClick={fill} className="w-full rounded-2xl border border-dashed border-brand-300 bg-brand-50 py-2.5 text-[12.5px] font-semibold text-brand-700">Fill with the sandbox sample from Jilo&apos;s docs</button>
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name"><input className={inputCls} value={f.firstName} onChange={set("firstName")} autoComplete="given-name" /></Field>
          <Field label="Last name"><input className={inputCls} value={f.lastName} onChange={set("lastName")} autoComplete="family-name" /></Field>
        </div>
        <Field label="Middle name (if any)"><input className={inputCls} value={f.middleName} onChange={set("middleName")} /></Field>
        <Field label="Date of birth"><input className={inputCls} type="date" value={f.dob} onChange={set("dob")} /></Field>
        <Field label="Email"><input className={inputCls} type="email" value={f.email} onChange={set("email")} autoComplete="email" /></Field>
        <Field label="Phone number" hint="The number linked to your BVN or NIN."><input className={inputCls} type="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="0801 234 5678" /></Field>
        <div>
          <span className="mb-1 block text-[12px] font-semibold text-mute">Identity number</span>
          <div className="mb-2 flex rounded-2xl bg-brand-100 p-1">
            {(["BVN", "NIN"] as const).map((t) => (
              <button key={t} onClick={() => setF((p) => ({ ...p, idType: t }))} className={`h-9 flex-1 rounded-xl text-[13px] font-semibold transition ${f.idType === t ? "bg-white text-brand-800 shadow-sm" : "text-brand-700"}`}>{t}</button>
            ))}
          </div>
          <input className={inputCls} inputMode="numeric" maxLength={11} value={f.idNo} onChange={set("idNo")} placeholder={`Your 11-digit ${f.idType}`} />
        </div>
        <Field label="Password"><input className={inputCls} type="password" value={f.password} onChange={set("password")} autoComplete="new-password" placeholder="At least 8 characters" /></Field>
      </div>
      <div className="p-6 pt-2"><Button busy={busy} onClick={submit}>Create account and verify</Button></div>
    </div>
  );
}
