"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Me, type SignedIn, type Verification } from "@/lib/client";
import type { Tier } from "@/lib/tiers";
import type { Snapshot } from "@/lib/view";
import { Auth } from "@/screens/Auth";
import { Activity } from "@/screens/Activity";
import { Cards } from "@/screens/Cards";
import { Home } from "@/screens/Home";
import { KycGate } from "@/screens/KycGate";
import { Profile } from "@/screens/Profile";
import { Send } from "@/screens/Send";
import { Sent } from "@/screens/Sent";
import { Upgrade } from "@/screens/Upgrade";
import { naira, TIERS } from "@/lib/tiers";
import { DevConsole } from "./DevConsole";
import { DialogHost, DialogProvider, useDialog } from "./Dialog";
import { KycSheet } from "./KycSheet";
import { PhoneShell } from "./PhoneShell";
import { Icon, Spinner } from "./ui";

type Screen = "home" | "cards" | "send" | "sent" | "activity" | "profile" | "upgrade";
type Sheet = { kind: "onboard" | "upgrade"; url: string; steps?: { key: string; label: string }[] };

const TABS: { id: Screen; icon: string; label: string }[] = [
  { id: "home", icon: "home", label: "Home" },
  { id: "cards", icon: "card", label: "Cards" },
  { id: "activity", icon: "list", label: "Activity" },
  { id: "profile", icon: "user", label: "Profile" },
];

export function BankApp() {
  return (
    <DialogProvider>
      <App />
    </DialogProvider>
  );
}

function App() {
  const dialog = useDialog();
  const [me, setMe] = useState<Me | null>(null);
  const [screen, setScreen] = useState<Screen>("home");
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ name: string; amount: number } | null>(null);
  const sheetRef = useRef<Sheet | null>(null);

  useEffect(() => { sheetRef.current = sheet; }, [sheet]);
  const load = useCallback(async () => {
    try { setMe(await api<Me>("/api/me")); }
    catch { setMe({ signedIn: false, config: { missing: [], ready: true, devConsole: false } }); }
  }, []);
  useEffect(() => {
    let live = true;
    api<Me>("/api/me")
      .then((m) => { if (live) setMe(m); })
      .catch(() => { if (live) setMe({ signedIn: false, config: { missing: [], ready: true, devConsole: false } }); });
    return () => { live = false; };
  }, []);

  const take = useCallback((s: Snapshot) => setMe({ signedIn: true, ...s }), []);

  /** Asks BankA's server to read what Jilo now records, and shows it. */
  const sync = useCallback(async (): Promise<SignedIn> => {
    const next = { signedIn: true as const, ...(await api<Snapshot>("/api/kyc/sync", { method: "POST" })) };
    setMe(next);
    return next;
  }, []);

  /** The customer is verified: say so, and what it means. */
  const verifiedDialog = useCallback((s: SignedIn) => {
    const info = s.tier ? TIERS[s.tier] : null;
    dialog.show({
      tone: "success", title: "You are verified",
      message: `Welcome to BankA, ${s.user.firstName}.${info ? ` You are on ${info.name} and can send up to ${naira(info.dailyLimit)} a day.` : ""}`,
      points: ["Your identity is confirmed", "Your account is open", "You can upgrade whenever you like"],
      primary: { label: "Go to my account" }, dismissible: false,
    });
  }, [dialog]);

  const reviewDialog = useCallback(() => dialog.show({
    tone: "warning", title: "We are reviewing your details",
    message: "Your verification needs a quick look from the bank. This usually takes a short while, and you can check again from the verification screen.",
    primary: { label: "OK" },
  }), [dialog]);

  const poll = useCallback(async () => {
    try {
      const s = await sync();
      const cur = sheetRef.current;
      if (!cur) return;
      if (cur.kind === "onboard" && (s.tier || s.kyc.status === "EDD_REQUIRED")) {
        setSheet(null);
        if (s.tier) verifiedDialog(s); else reviewDialog();
      }
      if (cur.kind === "upgrade" && s.upgrade && s.upgrade.status !== "AWAITING_DOCUMENTS") {
        setSheet(null);
        setScreen("upgrade");
      }
    } catch { /* the next tick tries again */ }
  }, [sync, verifiedDialog, reviewDialog]);

  // "Try again" in a dialog starts the verification again; it reaches the latest function through a ref, since the function offers itself.
  const retryRef = useRef<() => void>(() => undefined);

  const startOnboarding = useCallback(async () => {
    setBusy(true);
    try {
      const r = await api<{ iframeUrl: string | null }>("/api/kyc/onboard", { method: "POST" });
      if (r.iframeUrl) setSheet({ kind: "onboard", url: r.iframeUrl });
      else await sync();
    } catch (e) {
      dialog.show({
        tone: "error", title: "We could not start your verification", message: e instanceof Error ? e.message : "Please try again.",
        primary: { label: "Try again", onClick: () => retryRef.current() }, secondary: { label: "Close" },
      });
    } finally { setBusy(false); }
  }, [dialog, sync]);

  useEffect(() => { retryRef.current = () => { void startOnboarding(); }; }, [startOnboarding]);

  const onEvent = useCallback(async (kind: "complete" | "submitted" | "expired", detail?: string) => {
    setSheet(null);
    if (kind === "expired") {
      dialog.show({ tone: "warning", title: "That link has expired", message: "Start again and we will give you a fresh one.", primary: { label: "OK" } });
      return;
    }
    if (kind === "submitted") {
      setScreen("upgrade");
      dialog.show({
        tone: "success", title: "Documents sent", message: "Thank you. Your upgrade is now being checked.",
        points: ["Jilo checks your documents", "A BankA officer reviews and approves", "You can keep using your account meanwhile"],
        primary: { label: "OK" },
      });
    } else if (detail === "COMPLETED") {
      // The outcome is read from Jilo, not taken from the page's message; the dialog appears once the roster agrees.
    } else if (detail === "EDD_REQUIRED") {
      reviewDialog();
    } else {
      dialog.show({
        tone: "error", title: "We could not verify you", message: "The check did not go through. Make sure your face is clear and well lit, then try again.",
        primary: { label: "Try again", onClick: () => retryRef.current() }, secondary: { label: "Close" },
      });
    }
    try {
      const s = await sync();
      if (kind === "complete" && detail === "COMPLETED" && s.tier) verifiedDialog(s);
    } catch { /* shown on the next refresh */ }
    window.setTimeout(() => { void sync().catch(() => undefined); }, 2500);   // Jilo can take a moment to record the outcome
  }, [dialog, reviewDialog, sync, verifiedDialog]);

  const startUpgrade = async (target: Tier) => {
    setBusy(true);
    try {
      const r = await api<{ iframeUrl: string; steps: { key: string; label: string }[] } & Snapshot>("/api/kyc/upgrade", { body: { target } });
      take(r);
      setSheet({ kind: "upgrade", url: r.iframeUrl, steps: r.steps });
    } catch (e) {
      dialog.show({ tone: "error", title: "We could not start the upgrade", message: e instanceof Error ? e.message : "Please try again.", primary: { label: "OK" } });
    } finally { setBusy(false); }
  };

  /** A new account was just checked against Jilo: say what matched, then go into the face check. */
  const accountOpened = (m: Me, verification?: Verification | null) => {
    setMe(m);
    setScreen("home");
    if (!verification) return;                                   // Jilo is not connected: the home screen offers the verification
    const url = verification.iframeUrl;
    dialog.show({
      tone: "success", title: "Account created",
      message: verification.matched.length
        ? "Your details agree with the national record. One last step: a quick face check, so we know it is really you."
        : "Your verification has started. One last step: a quick face check, so we know it is really you.",
      points: verification.matched.map((f) => `We matched ${f}`),
      primary: { label: url ? "Start face check" : "Continue", onClick: () => { if (url) setSheet({ kind: "onboard", url }); else void sync().catch(() => undefined); } },
      dismissible: false,
    });
  };

  const signOut = async () => {
    await api("/api/auth/logout", { method: "POST" });
    setSheet(null); setScreen("home");
    await load();
  };

  /** Test shortcut: the customer is stuck in the bank's review, so put them on Tier 1 and go on to the upgrade. */
  const skipReview = async () => {
    setBusy(true);
    try { take(await api<Snapshot>("/api/dev/verify", { method: "POST" })); }
    catch (e) { dialog.show({ tone: "error", title: "Could not skip the review", message: e instanceof Error ? e.message : "Please try again.", primary: { label: "OK" } }); }
    finally { setBusy(false); }
  };

  const reset = async () => {
    await api("/api/dev/reset", { method: "POST" });
    setSheet(null); setScreen("home");
    await load();
  };

  const checkNow = async () => { setBusy(true); try { await sync(); } catch (e) { dialog.show({ tone: "error", title: "Could not check", message: e instanceof Error ? e.message : "Please try again.", primary: { label: "OK" } }); } finally { setBusy(false); } };

  const goto = (s: Screen) => setScreen(s);

  let body: React.ReactNode;
  let tabs = false;
  let dark = false;
  if (!me) {
    body = <div className="grid flex-1 place-items-center text-brand-600"><Spinner size={30} /></div>;
  } else if (!me.signedIn) {
    dark = true;
    body = <Auth missing={me.config.missing} demo={me.config.devConsole} onIn={accountOpened} />;
  } else if (!me.tier) {
    body = <KycGate me={me} busy={busy} onStart={startOnboarding} onCheck={checkNow} onSignOut={signOut} onSkip={me.config.devConsole ? skipReview : undefined} />;
  } else if (screen === "sent" && sent) {
    dark = true;
    body = <Sent name={sent.name} amount={sent.amount} onDone={() => goto("home")} />;
  } else if (screen === "send") {
    body = <Send me={me} onBack={() => goto("home")} onSent={(name, amount) => { setSent({ name, amount }); setScreen("sent"); }} onSnapshot={setMe} go={goto} />;
  } else if (screen === "upgrade") {
    body = <Upgrade me={me} busy={busy} onBack={() => goto("home")} onStart={startUpgrade} onCheck={checkNow} />;
  } else {
    tabs = true;
    body = screen === "cards" ? <Cards me={me} onSnapshot={setMe} go={goto} />
      : screen === "activity" ? <Activity me={me} />
      : screen === "profile" ? <Profile me={me} go={goto} onSignOut={signOut} onCheck={checkNow} />
      : <Home me={me} go={goto} />;
  }

  return (
    <main className="flex min-h-dvh items-center justify-center gap-8 sm:p-6">
      <PhoneShell dark={dark}>
        {body}
        {tabs && (
          <nav style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }} className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-around rounded-t-[28px] bg-white/90 px-3 pt-2 shadow-[0_-12px_30px_-18px_rgba(100,60,200,.45)] backdrop-blur">
            {TABS.slice(0, 2).map((t) => <TabButton key={t.id} t={t} active={screen === t.id} onClick={() => goto(t.id)} />)}
            <button onClick={() => goto("send")} aria-label="Send money" className="-mt-7 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-b from-brand-500 to-brand-700 text-white shadow-[0_14px_26px_-8px_rgba(124,62,232,.8)] transition active:scale-95"><Icon name="send" size={24} /></button>
            {TABS.slice(2).map((t) => <TabButton key={t.id} t={t} active={screen === t.id} onClick={() => goto(t.id)} />)}
          </nav>
        )}
        {sheet && (
          <KycSheet
            title={sheet.kind === "onboard" ? "Verify your identity" : "Upgrade your account"}
            url={sheet.url}
            steps={sheet.steps}
            onEvent={onEvent}
            onPoll={poll}
            onClose={() => { setSheet(null); void sync().catch(() => undefined); }}
          />
        )}
        <DialogHost />
      </PhoneShell>
      {me?.config.devConsole && <DevConsole onReset={reset} />}
    </main>
  );
}

function TabButton({ t, active, onClick }: { t: { icon: string; label: string }; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex w-16 flex-col items-center gap-0.5 py-1 text-[10.5px] font-semibold transition ${active ? "text-brand-700" : "text-mute"}`}>
      <Icon name={t.icon} size={22} stroke={active ? 2.3 : 1.8} />{t.label}
    </button>
  );
}
