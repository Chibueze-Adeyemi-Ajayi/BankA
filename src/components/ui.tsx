import type { ReactNode } from "react";

const PATHS: Record<string, string> = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  card: "M3 6h18v12H3zM3 10h18M7 15h3",
  send: "M4 12l16-8-6 16-3-7z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4.5-6 8-6s7 2 8 6",
  back: "M15 5l-7 7 7 7",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  check: "M5 13l4 4 10-10",
  clock: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 018 0v3",
  up: "M7 17L17 7M9 7h8v8",
  down: "M17 7L7 17M15 17H7V9",
  chevron: "M9 5l7 7-7 7",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  heart: "M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z",
  film: "M4 5h16v14H4zM4 9h16M9 5v14",
  wifi: "M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0",
  external: "M14 4h6v6M20 4l-9 9M18 14v5H5V6h5",
  refresh: "M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5M21 12a9 9 0 01-15 6.7L3 16M3 21v-5h5",
  alert: "M12 8v5M12 17h.01M10.3 3.9L2.5 18a2 2 0 001.7 3h15.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  share: "M12 3v12M8 7l4-4 4 4M5 12v7a1 1 0 001 1h12a1 1 0 001-1v-7",
};

export function Icon({ name, size = 22, stroke = 1.9, className = "" }: { name: keyof typeof PATHS | string; size?: number; stroke?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name] ?? ""} />
    </svg>
  );
}

const AVATAR_TONES = [
  ["#f5b3ff", "#9a6bff"], ["#ffd6a8", "#ff8f6b"], ["#a8e6ff", "#6b8bff"], ["#b8f5d0", "#38b2a3"], ["#ffc0d9", "#d65f9a"], ["#d6c4ff", "#7c5cff"],
];

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = AVATAR_TONES[h % AVATAR_TONES.length];
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return (
    <span className="grid shrink-0 place-items-center rounded-2xl font-semibold text-white shadow-sm" style={{ width: size, height: size, background: `linear-gradient(135deg, ${a}, ${b})`, fontSize: size * 0.36 }}>
      {initials || "?"}
    </span>
  );
}

export function Spinner({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`spin ${className}`} fill="none" aria-label="Loading">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity=".25" />
      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Button({ children, onClick, disabled, busy, variant = "primary", className = "", type = "button" }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; busy?: boolean; variant?: "primary" | "soft" | "ghost" | "light"; className?: string; type?: "button" | "submit";
}) {
  const styles = {
    primary: "bg-gradient-to-b from-brand-500 to-brand-700 text-white shadow-[0_10px_24px_-8px_rgba(124,62,232,.7)] hover:brightness-105",
    soft: "bg-brand-100 text-brand-800 hover:bg-brand-200",
    ghost: "bg-transparent text-brand-700 hover:bg-brand-50",
    light: "bg-white text-brand-700 shadow-sm hover:bg-brand-50",
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled || busy} className={`flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-semibold transition active:scale-[.98] disabled:opacity-55 ${styles} ${className}`}>
      {busy && <Spinner />}
      {children}
    </button>
  );
}

export function Pill({ children, tone = "brand" }: { children: ReactNode; tone?: "brand" | "green" | "amber" | "red" | "gray" }) {
  const t = { brand: "bg-brand-100 text-brand-800", green: "bg-emerald-100 text-emerald-800", amber: "bg-amber-100 text-amber-800", red: "bg-rose-100 text-rose-800", gray: "bg-slate-100 text-slate-600" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${t}`}>{children}</span>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-semibold text-mute">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-mute">{hint}</span>}
    </label>
  );
}

export const inputCls = "h-12 w-full rounded-2xl border border-brand-100 bg-white/90 px-4 text-[16px] outline-none transition placeholder:text-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

export function TopBar({ title, onBack, right }: { title?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <div className="flex h-14 shrink-0 items-center justify-between px-5">
      {onBack ? (
        <button onClick={onBack} aria-label="Back" className="grid h-9 w-9 place-items-center rounded-full bg-white/70 text-ink shadow-sm"><Icon name="back" size={20} /></button>
      ) : <span className="h-9 w-9" />}
      <h1 className="text-[16px] font-semibold">{title}</h1>
      {right ?? <span className="h-9 w-9" />}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "ok"; children: ReactNode }) {
  const t = { info: "bg-brand-50 text-brand-900 border-brand-100", warn: "bg-amber-50 text-amber-900 border-amber-200", error: "bg-rose-50 text-rose-900 border-rose-200", ok: "bg-emerald-50 text-emerald-900 border-emerald-200" }[tone];
  return <div className={`rounded-2xl border px-4 py-3 text-[13px] leading-snug ${t}`}>{children}</div>;
}
