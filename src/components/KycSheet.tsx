"use client";

import { useEffect, useMemo, useState } from "react";
import { parseHostedEvent } from "@/lib/hostedEvents";
import { Icon, Spinner } from "./ui";

/**
 * Shows one of Jilo's hosted pages (the face check and documents, or a tier upgrade) inside the phone. The page reports
 * progress with postMessage; those messages only move BankA's screen along. While the sheet is open BankA also asks its own
 * server what Jilo records, which is what decides the outcome.
 */
export function KycSheet({ title, url: first, steps, onEvent, onPoll, onClose }: {
  title: string;
  url: string;
  steps?: { key: string; label: string }[];
  onEvent: (kind: "complete" | "submitted" | "expired", detail?: string) => void;
  onPoll: () => Promise<void>;
  onClose: () => void;
}) {
  const [url, setUrl] = useState(first);
  const [loaded, setLoaded] = useState(false);
  const origin = useMemo(() => {
    try { return new URL(url).origin; } catch { return ""; }
  }, [url]);

  useEffect(() => {
    const listener = (ev: MessageEvent) => {
      if (!origin || ev.origin !== origin) return;          // only the page we opened may move our screen
      const e = parseHostedEvent(ev.data);
      if (e.kind === "next") { setLoaded(false); setUrl(e.url); }
      else if (e.kind === "complete") onEvent("complete", e.status);
      else if (e.kind === "submitted") onEvent("submitted", e.status);
      else if (e.kind === "expired") onEvent("expired");
      else if (e.kind === "closed") onClose();
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, [origin, onEvent, onClose]);

  useEffect(() => {
    const t = window.setInterval(() => { void onPoll(); }, 4000);
    return () => window.clearInterval(t);
  }, [onPoll]);

  return (
    <div className="sheet-in absolute inset-0 z-40 flex flex-col bg-white">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-brand-50 px-4">
        <div className="flex items-center gap-2 text-[15px] font-semibold"><Icon name="shield" size={18} className="text-brand-600" />{title}</div>
        <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-ink"><Icon name="close" size={18} /></button>
      </div>
      {steps && steps.length > 0 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto bg-brand-50/70 px-4 py-2 text-[11px] font-medium text-brand-800 scroll-quiet">
          <span className="shrink-0 text-mute">You will be asked for:</span>
          {steps.map((s) => <span key={s.key} className="shrink-0 rounded-full bg-white px-2 py-0.5">{s.label}</span>)}
        </div>
      )}
      <div className="relative min-h-0 flex-1 bg-white">
        {!loaded && <div className="absolute inset-0 grid place-items-center text-brand-600"><Spinner size={28} /></div>}
        <iframe key={url} src={url} title={title} allow="camera; microphone; geolocation; clipboard-write" onLoad={() => setLoaded(true)} className="h-full w-full border-0" />
      </div>
      <div className="shrink-0 border-t border-brand-50 bg-brand-50/60 px-4 py-2.5 text-[11.5px] leading-snug text-mute">
        Page blank or camera blocked? Jilo only shows its pages on origins it has allowed, and this app is on <b className="text-ink">{typeof window === "undefined" ? "" : window.location.origin}</b>.{" "}
        <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-700 underline">Open in a new tab<Icon name="external" size={12} /></a> and this screen will update itself.
      </div>
    </div>
  );
}
