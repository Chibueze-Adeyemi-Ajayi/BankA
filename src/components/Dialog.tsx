"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Icon, Spinner } from "./ui";

export type DialogTone = "success" | "error" | "warning" | "info" | "busy";

export interface DialogAction {
  label: string;
  onClick?: () => void;
}

export interface DialogSpec {
  tone: DialogTone;
  title: string;
  message?: string;
  /** Short lines shown under the message, each with a tick (what was checked, what is next). */
  points?: string[];
  primary?: DialogAction;
  secondary?: DialogAction;
  /** A tap outside closes it. Off for a "checking…" dialog and for ones the customer must answer. */
  dismissible?: boolean;
}

interface DialogApi {
  show: (spec: DialogSpec) => void;
  close: () => void;
  /** A "checking…" dialog with a spinner and no buttons; close() when the work is done. */
  busy: (title: string, message?: string) => void;
}

const Ctx = createContext<DialogApi | null>(null);
const SpecCtx = createContext<{ spec: DialogSpec | null; close: () => void }>({ spec: null, close: () => undefined });

/** One modal at a time, drawn inside the phone. Wrap the app with it, put <DialogHost /> inside the phone, call useDialog() anywhere. */
export function DialogProvider({ children }: { children: ReactNode }) {
  const [spec, setSpec] = useState<DialogSpec | null>(null);
  const close = useCallback(() => setSpec(null), []);
  const api = useMemo<DialogApi>(() => ({
    show: (s) => setSpec({ dismissible: true, ...s }),
    close,
    busy: (title, message) => setSpec({ tone: "busy", title, message, dismissible: false }),
  }), [close]);
  return (
    <Ctx.Provider value={api}>
      <SpecCtx.Provider value={{ spec, close }}>{children}</SpecCtx.Provider>
    </Ctx.Provider>
  );
}

export function useDialog(): DialogApi {
  const api = useContext(Ctx);
  if (!api) throw new Error("useDialog needs a DialogProvider");
  return api;
}

const TONES: Record<Exclude<DialogTone, "busy">, { ring: string; icon: string; name: string; glow: string }> = {
  success: { ring: "bg-emerald-100 text-emerald-600", icon: "check", name: "success", glow: "shadow-[0_18px_36px_-16px_rgba(16,185,129,.7)]" },
  error: { ring: "bg-rose-100 text-rose-500", icon: "close", name: "error", glow: "shadow-[0_18px_36px_-16px_rgba(244,63,94,.6)]" },
  warning: { ring: "bg-amber-100 text-amber-600", icon: "alert", name: "warning", glow: "shadow-[0_18px_36px_-16px_rgba(245,158,11,.6)]" },
  info: { ring: "bg-brand-100 text-brand-600", icon: "shield", name: "info", glow: "shadow-[0_18px_36px_-16px_rgba(124,62,232,.6)]" },
};

export function DialogHost() {
  const { spec, close } = useContext(SpecCtx);
  if (!spec) return null;
  const run = (a?: DialogAction) => { close(); a?.onClick?.(); };
  const tone = spec.tone === "busy" ? null : TONES[spec.tone];
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-[#1c1633]/45 px-6 backdrop-blur-[3px]" onClick={() => { if (spec.dismissible) close(); }}>
      <div role={spec.tone === "error" ? "alertdialog" : "dialog"} aria-modal="true" aria-label={spec.title}
        className="pop w-full max-w-[330px] rounded-[30px] bg-white p-6 text-center shadow-[0_40px_80px_-30px_rgba(40,20,100,.6)]" onClick={(e) => e.stopPropagation()}>
        <div className={`mx-auto mb-4 grid h-[72px] w-[72px] place-items-center rounded-full ${tone ? `${tone.ring} ${tone.glow}` : "bg-brand-100 text-brand-600"}`}>
          {tone ? <Icon name={tone.icon} size={34} stroke={2.4} /> : <Spinner size={32} />}
        </div>
        <h2 className="text-[19px] font-extrabold leading-tight tracking-tight">{spec.title}</h2>
        {spec.message && <p className="mt-2 text-[13.5px] leading-relaxed text-mute">{spec.message}</p>}
        {spec.points && spec.points.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-left">
            {spec.points.map((p) => (
              <li key={p} className="flex items-start gap-2 rounded-xl bg-brand-50 px-3 py-2 text-[12.5px] leading-snug text-ink">
                <Icon name="check" size={15} stroke={2.6} className="mt-0.5 shrink-0 text-emerald-600" />{p}
              </li>
            ))}
          </ul>
        )}
        {(spec.primary || spec.secondary) && (
          <div className="mt-5 space-y-2">
            {spec.primary && (
              <button onClick={() => run(spec.primary)} className="h-12 w-full rounded-2xl bg-gradient-to-b from-brand-500 to-brand-700 text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(124,62,232,.7)] transition active:scale-[.98]">{spec.primary.label}</button>
            )}
            {spec.secondary && (
              <button onClick={() => run(spec.secondary)} className="h-11 w-full rounded-2xl text-[14px] font-semibold text-brand-700 transition hover:bg-brand-50">{spec.secondary.label}</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
