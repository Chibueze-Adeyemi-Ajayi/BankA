/**
 * What Jilo's hosted pages tell the page around them (window.postMessage). The message is a cue for BankA's screen, never the
 * record of an outcome: BankA reads that from Jilo afterwards.
 */
export type HostedEvent =
  | { kind: "next"; url: string }
  | { kind: "complete"; status: string }
  | { kind: "submitted"; upgradeId?: string; status?: string }
  | { kind: "closed" }
  | { kind: "expired" }
  | { kind: "ignore" };

export function parseHostedEvent(raw: unknown): HostedEvent {
  let obj: unknown = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch {
      return { kind: "ignore" };
    }
  }
  if (!obj || typeof obj !== "object") return { kind: "ignore" };
  const top = obj as Record<string, unknown>;
  const nested = top.data && typeof top.data === "object" ? (top.data as Record<string, unknown>) : {};
  const d = { ...top, ...nested };
  const type = typeof d.type === "string" ? d.type : "";
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);

  if (type.endsWith("_NEXT_STEP")) {
    const url = str(d.iframe_url);
    return url ? { kind: "next", url } : { kind: "ignore" };
  }
  if (type === "LIVENESS_COMPLETE" || type === "DOCUMENT_SCAN_COMPLETE") return { kind: "complete", status: str(d.status) ?? "COMPLETED" };
  if (type === "TIER_UPGRADE_SUBMITTED") return { kind: "submitted", upgradeId: str(d.upgrade_id), status: str(d.status) };
  if (type === "TIER_UPGRADE_EXPIRED") return { kind: "expired" };
  if (type.endsWith("_CLOSE") || type.endsWith("_BACK")) return { kind: "closed" };
  return { kind: "ignore" };
}
