"use client";

import { useEffect, useState } from "react";
import type { LogEntry } from "@/lib/db";
import { Icon } from "./ui";

/** Beside the phone on a wide screen: every call BankA's server makes to Jilo, and what came back. For testing the KYC. */
export function DevConsole({ onReset }: { onReset: () => void }) {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const res = await fetch("/api/dev/log", { cache: "no-store" });
        const data = (await res.json()) as { entries: LogEntry[] };
        if (live) setEntries(data.entries);
      } catch { /* the console is only a window; try again next tick */ }
    };
    void load();
    const t = window.setInterval(load, 2000);
    return () => { live = false; window.clearInterval(t); };
  }, []);

  return (
    <aside className="hidden h-[844px] max-h-[94dvh] w-[430px] shrink-0 flex-col overflow-hidden rounded-[28px] border border-white/60 bg-white/70 shadow-[0_30px_70px_-35px_rgba(60,30,140,.45)] backdrop-blur xl:flex">
      <div className="flex items-center justify-between border-b border-brand-100 px-5 py-4">
        <div>
          <div className="text-[15px] font-semibold">Jilo console</div>
          <div className="text-[12px] text-mute">Calls BankA makes to Jilo Intelligence, newest first</div>
        </div>
        <button onClick={onReset} className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-[12px] font-semibold text-brand-800 hover:bg-brand-100"><Icon name="refresh" size={14} />Reset demo</button>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4 scroll-quiet">
        {entries.length === 0 && <p className="px-2 py-10 text-center text-[13px] text-mute">Nothing yet. Start the verification in the phone and the calls will show up here.</p>}
        {entries.map((e) => (
          <div key={e.id} className="rounded-2xl border border-brand-100 bg-white">
            <button onClick={() => setOpen(open === e.id ? null : e.id)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
              <span className="rounded-md bg-brand-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-800">{e.method}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-[11.5px]">{e.path}</span>
              <span className={`font-mono text-[11px] font-bold ${e.status >= 200 && e.status < 300 ? "text-emerald-600" : "text-rose-600"}`}>{e.status || "ERR"}</span>
              <span className="text-[10px] text-mute">{e.ms}ms</span>
            </button>
            {open === e.id && (
              <div className="space-y-2 border-t border-brand-50 px-3 py-2">
                {e.request !== undefined && <Json label="Request" value={e.request} />}
                <Json label="Response" value={e.response} />
              </div>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}

function Json({ label, value }: { label: string; value: unknown }) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-mute">{label}</div>
      <pre className="max-h-56 overflow-auto rounded-xl bg-[#1c1633] p-3 font-mono text-[10.5px] leading-snug text-[#e9e4ff]">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}
