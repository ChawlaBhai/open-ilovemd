import type { IncomingMessage } from "node:http";
import { NextRequest, NextResponse } from "next/server";
import { createGunzip } from "node:zlib";
import { openPublic, publicUrl } from "@/lib/safeUrl";

const MOST = 5_000_000;
const no = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(req: NextRequest) {
  const asked = req.nextUrl.searchParams.get("url");
  if (!asked) return no("Paste a web address first.", 400);
  const end = AbortSignal.timeout(12_000);
  try {
    let at = asked, response: IncomingMessage | null = null;
    // Each step of a redirect is checked like the first address.
    for (let hop = 0; hop < 6; hop++) {
      const url = await publicUrl(at);
      if (!url) return no("That address can't be opened. Use a full public address, like https://example.com/page.", 400);
      const r = await openPublic(url, { "User-Agent": "Mozilla/5.0 (compatible; OpenILoveMD/1.0)", "Accept": "text/html,application/xhtml+xml", "Accept-Language": "en-US,en;q=0.9", "Accept-Encoding": "gzip, identity" }, end);
      const status = r.statusCode ?? 0, next = status >= 300 && status < 400 ? r.headers.location : null;
      if (!next) { response = r; at = url.href; break; }
      r.destroy();
      at = new URL(next, url).href;
    }
    if (!response) return no("That page keeps sending us somewhere else, so we stopped.", 502);
    const status = response.statusCode ?? 0, type = response.headers["content-type"] ?? "";
    if (status >= 400) response.destroy();
    if (status === 404 || status === 410) return no("That page doesn't exist. Check the address.", 404);
    if (status < 200 || status > 299) return no(`That website didn't let us read the page (it answered ${status}). Open it yourself, save it as HTML and use HTML to Markdown, or use our browser extension.`, 502);
    if (type && !/text\/|html|xml/i.test(type)) { response.destroy(); return no("That link is a file, not a web page. Download it and convert it with the tool for that file.", 415); }
    const body = response.headers["content-encoding"] === "gzip" ? response.pipe(createGunzip()) : response, parts: Buffer[] = [];
    if (body !== response) response.on("error", (problem) => body.destroy(problem));
    let size = 0;
    for await (const value of body) {
      size += value.length;
      if (size > MOST) { response.destroy(); return no("That page is too big for us to read.", 413); }
      parts.push(value);
    }
    const charset = /charset=["']?([\w-]+)/i.exec(type)?.[1] ?? "utf-8";
    let html: string;
    try { html = new TextDecoder(charset).decode(Buffer.concat(parts)); } catch { html = Buffer.concat(parts).toString("utf8"); }
    return NextResponse.json({ html, url: at });
  } catch {
    if (end.aborted) return no("That website took too long to answer. Try again in a minute.", 504);
    return no("We couldn't reach that website. Check the address for a typing mistake.", 502);
  }
}
