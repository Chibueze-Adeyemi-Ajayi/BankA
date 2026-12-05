import type { ReactNode } from "react";
import { Icon } from "./ui";

/** The phone: a bezel on a large screen, the whole window on a real phone. Everything BankA shows lives inside it. */
export function PhoneShell({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <div className="relative mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-[#f6f1ff] sm:h-[844px] sm:max-h-[94dvh] sm:w-[390px] sm:rounded-[46px] sm:border-[10px] sm:border-[#1c1633] sm:shadow-[0_40px_90px_-30px_rgba(60,30,140,.55)]">
      {/* On a real phone: keep clear of the notch and the home bar (zero on a desktop). */}
      <div className="shrink-0 sm:hidden" style={{ height: "env(safe-area-inset-top)" }} />
      <StatusBar dark={dark} />
      <div className="relative flex min-h-0 flex-1 flex-col" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>{children}</div>
    </div>
  );
}

function StatusBar({ dark }: { dark: boolean }) {
  return (
    <div className={`pointer-events-none relative z-30 hidden h-9 shrink-0 items-end justify-between px-7 pb-1 text-[12px] font-semibold sm:flex ${dark ? "text-white" : "text-ink"}`}>
      <span>9:41</span>
      <span className="absolute left-1/2 top-2 h-[22px] w-24 -translate-x-1/2 rounded-full bg-[#1c1633]" />
      <span className="flex items-center gap-1.5"><Icon name="wifi" size={14} stroke={2.2} /><span className="h-[10px] w-[20px] rounded-[3px] border border-current p-[1px]"><span className="block h-full w-3/4 rounded-[1px] bg-current" /></span></span>
    </div>
  );
}
