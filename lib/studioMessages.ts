/** What the browser extension may hand to Studio. All of it is text from some web page, never to be trusted. */
export type Handoff =
  | { kind: "text"; text: string }
  | { kind: "page"; type: string; title: string; author: string; date: string; url: string; html: string; headings: { level: number; text: string }[] };

const str = (v: unknown, most = 2_000) => (typeof v === "string" ? v.slice(0, most) : "");

/**
 * The extension's content script runs inside our own tab and posts to that tab's window, so a real message always has
 * our origin and our window. Another website that opened Studio has neither, and is ignored.
 */
export function readHandoff(event: Pick<MessageEvent, "data" | "origin" | "source">, self: { location: { origin: string } }): Handoff | null {
  if (event.origin !== self.location.origin || (event.source as unknown) !== self) return null;
  const m = event.data as { type?: unknown; text?: unknown; data?: Record<string, unknown> } | null;
  if (!m || typeof m !== "object") return null;
  if (m.type === "ILOVEMD_PREFILL_TABS" && typeof m.text === "string" && m.text) return { kind: "text", text: m.text };
  if (m.type === "ILOVEMD_PREFILL_RAW_HTML" && m.data && typeof m.data === "object") {
    const d = m.data;
    const headings = (Array.isArray(d.headings) ? d.headings : []).slice(0, 2_000).map((h) => ({ level: Math.min(6, Math.max(1, Number(h?.level) || 1)), text: str(h?.text) }));
    return { kind: "page", type: str(d.type), title: str(d.title), author: str(d.author), date: str(d.date), url: str(d.url, 8_000), html: typeof d.html === "string" ? d.html : "", headings };
  }
  return null;
}
