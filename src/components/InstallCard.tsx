"use client";

import { useSyncExternalStore } from "react";
import { installHelp, type InstallHelp } from "@/lib/pwa";
import { Icon } from "./ui";

/** The browser's "install" offer, kept from the moment it arrives (it can fire before the screen has mounted). */
interface DeferredPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
interface InstallState { prompt: DeferredPrompt | null; installed: boolean }

let state: InstallState = { prompt: null, installed: false };
const listeners = new Set<() => void>();
const set = (next: InstallState) => { state = next; listeners.forEach((l) => l()); };

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); set({ ...state, prompt: e as DeferredPrompt }); });
  window.addEventListener("appinstalled", () => set({ prompt: null, installed: true }));
}

const subscribeInstall = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const getInstall = () => state;
const serverInstall: InstallState = { prompt: null, installed: false };

function subscribeStandalone(cb: () => void) {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getStandalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const DISMISS_KEY = "banka-install-dismissed";
const dismissListeners = new Set<() => void>();
function subscribeDismissed(cb: () => void) {
  dismissListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { dismissListeners.delete(cb); window.removeEventListener("storage", cb); };
}
const getDismissed = () => { try { return localStorage.getItem(DISMISS_KEY) === "1"; } catch { return false; } };

/** What to tell this visitor about adding BankA to their home screen, or none. */
export function useInstallHelp(): { help: InstallHelp; install: () => Promise<void> } {
  const inst = useSyncExternalStore(subscribeInstall, getInstall, () => serverInstall);
  const standalone = useSyncExternalStore(subscribeStandalone, getStandalone, () => false);
  const help = typeof navigator === "undefined"
    ? ({ kind: "none" } as InstallHelp)
    : installHelp({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints, standalone: standalone || inst.installed, canPrompt: inst.prompt !== null });
  const install = async () => {
    const p = state.prompt;
    if (!p) return;
    await p.prompt();
    await p.userChoice.catch(() => undefined);
    set({ ...state, prompt: null });                          // a prompt can be used once
  };
  return { help, install };
}

function ShareGlyph() {
  return <span className="mx-1 inline-grid h-5 w-5 translate-y-[3px] place-items-center rounded-md bg-brand-100 text-brand-700"><Icon name="share" size={13} stroke={2.2} /></span>;
}

function Steps({ help }: { help: InstallHelp }) {
  if (help.kind === "ios-share") {
    return (
      <ol className="mt-2 space-y-1.5 text-[12.5px] leading-snug">
        <li>1. {help.browser === "safari" ? "Tap" : "Open this page in Safari if you can, or tap"} <ShareGlyph /> <b>Share</b>{help.browser === "safari" ? " at the bottom of the screen." : "."}</li>
        <li>2. Scroll and tap <b>Add to Home Screen</b>.</li>
        <li>3. Tap <b>Add</b>. BankA appears on your home screen.</li>
      </ol>
    );
  }
  if (help.kind === "android-menu") {
    return (
      <ol className="mt-2 space-y-1.5 text-[12.5px] leading-snug">
        <li>1. Tap the browser menu <b>⋮</b> at the top right.</li>
        <li>2. Tap <b>Install app</b> or <b>Add to Home screen</b>.</li>
        <li>3. Confirm. BankA appears on your home screen.</li>
      </ol>
    );
  }
  if (help.kind === "open-browser") {
    return <p className="mt-2 text-[12.5px] leading-snug">You are inside another app&apos;s browser, which cannot add BankA to your home screen. Open this page in Safari or Chrome first.</p>;
  }
  return null;
}

/**
 * "Add BankA to your home screen": a one-button install where the browser offers it (Android, Chrome), and the exact taps where it
 * does not (iPhone). Shows nothing once BankA is open from the home screen.
 */
export function InstallCard({ onDark = false, dismissible = false }: { onDark?: boolean; dismissible?: boolean }) {
  const { help, install } = useInstallHelp();
  const dismissed = useSyncExternalStore(subscribeDismissed, getDismissed, () => false);
  if (help.kind === "none" || (dismissible && dismissed)) return null;
  const close = () => { try { localStorage.setItem(DISMISS_KEY, "1"); } catch { /* the card just comes back next time */ } dismissListeners.forEach((l) => l()); };
  return (
    <div className={`rise relative rounded-3xl p-4 ${onDark ? "bg-white/15 text-white backdrop-blur" : "bg-white text-ink shadow-[0_12px_30px_-18px_rgba(100,60,200,.45)]"}`}>
      {dismissible && <button onClick={close} aria-label="Dismiss" className={`absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full ${onDark ? "bg-white/15" : "bg-brand-50"}`}><Icon name="close" size={14} /></button>}
      <div className="flex items-center gap-3 pr-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-[18px] font-black text-white">A</span>
        <div>
          <div className="text-[14.5px] font-bold">Add BankA to your home screen</div>
          <div className={`text-[12px] ${onDark ? "text-white/75" : "text-mute"}`}>Opens like an app: full screen, one tap.</div>
        </div>
      </div>
      {help.kind === "prompt" ? (
        <button onClick={() => void install()} className="mt-3 h-11 w-full rounded-2xl bg-gradient-to-b from-brand-500 to-brand-700 text-[14px] font-semibold text-white">Install</button>
      ) : <Steps help={help} />}
    </div>
  );
}
