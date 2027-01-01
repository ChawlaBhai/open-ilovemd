import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";

function isPrivate(ip: string): boolean {
  const v4 = /^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.(\d+)$/i.exec(ip);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19));
  }
  return /^(::|f[cd]|fe[89a-f]|ff|64:ff9b:|2002:|2001:(0{0,4}:|:))/i.test(ip);
}

/** Only public web pages: never an address inside the server's own network. */
export async function publicUrl(raw: string): Promise<URL | null> {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password || (u.port && !["80", "443"].includes(u.port))) return null;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return isPrivate(host) ? null : u;
  if (!host.includes(".") || /\.(local|internal|localhost)$/i.test(host)) return null;
  const found = await dns.promises.lookup(host, { all: true });
  return found.length && !found.some((x) => isPrivate(x.address)) ? u : null;
}

/** Looks the name up for a connection and refuses a private answer. */
const publicLookup: LookupFunction = (host, options, done) => {
  dns.lookup(host, { ...options, all: true }, (problem, found) => {
    if (!problem && (!found.length || found.some((x) => isPrivate(x.address)))) problem = Object.assign(new Error(`${host} leads to a private address`), { code: "EPRIVATE" });
    if (problem) done(problem, "", 0);
    else if (options.all) done(null, found);
    else done(null, found[0].address, found[0].family);
  });
};

/**
 * Opens an address that publicUrl allowed. The name server can give another answer now than it gave a moment ago,
 * so the address that is really connected to is checked here, and fetch() is not used. Redirects are not followed.
 */
export function openPublic(url: URL, headers: Record<string, string>, signal: AbortSignal): Promise<http.IncomingMessage> {
  return new Promise((resolve, reject) => {
    (url.protocol === "https:" ? https : http).get(url, { agent: false, headers, lookup: publicLookup, signal }, resolve).on("error", reject);
  });
}
