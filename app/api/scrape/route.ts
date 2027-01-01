import { NextRequest, NextResponse } from "next/server";
import { publicUrl } from "@/lib/safeUrl";

const MOST = 5_000_000;
const no = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(req: NextRequest) {
  const asked = req.nextUrl.searchParams.get("url");
  if (!asked) return no("Paste a web address first.", 400);
  const end = AbortSignal.timeout(12_000);
  try {
    let at = asked, response: Response | null = null;
    // Each step of a redirect is checked like the first address.
    for (let hop = 0; hop < 6; hop++) {
      const url = await publicUrl(at);
      if (!url) return no("That address can't be opened. Use a full public address, like https://example.com/page.", 400);
      const r = await fetch(url, { redirect: "manual", signal: end, headers: { "User-Agent": "Mozilla/5.0 (compatible; OpenILoveMD/1.0)", "Accept": "text/html,application/xhtml+xml", "Accept-Language": "en-US,en;q=0.9" } });
      const next = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
      if (!next) { response = r; at = url.href; break; }
      at = new URL(next, url).href;
    }
    if (!response) return no("That page keeps sending us somewhere else, so we stopped.", 502);
    if (response.status === 404 || response.status === 410) return no("That page doesn't exist. Check the address.", 404);
    if (!response.ok) return no(`That website didn't let us read the page (it answered ${response.status}). Open it yourself, save it as HTML and use HTML to Markdown, or use our browser extension.`, 502);
    if (!/text\/|html|xml/i.test(response.headers.get("content-type") ?? "text/html")) return no("That link is a file, not a web page. Download it and convert it with the tool for that file.", 415);
    const reader = response.body?.getReader(), parts: Uint8Array[] = [];
    let size = 0;
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MOST) { await reader.cancel(); return no("That page is too big for us to read.", 413); }
      parts.push(value);
    }
    const charset = /charset=["']?([\w-]+)/i.exec(response.headers.get("content-type") ?? "")?.[1] ?? "utf-8";
    let html: string;
    try { html = new TextDecoder(charset).decode(Buffer.concat(parts)); } catch { html = Buffer.concat(parts).toString("utf8"); }
    return NextResponse.json({ html, url: at });
  } catch (err) {
    if ((err as Error)?.name === "TimeoutError") return no("That website took too long to answer. Try again in a minute.", 504);
    return no("We couldn't reach that website. Check the address for a typing mistake.", 502);
  }
}
