import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

function isPrivate(ip: string): boolean {
  const v4 = /^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.(\d+)$/i.exec(ip);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19));
  }
  return /^(::|::1|f[cd]|fe[89ab]|ff|64:ff9b:|::ffff:)/i.test(ip);
}

/** Only public web pages: never an address inside the server's own network. */
export async function publicUrl(raw: string): Promise<URL | null> {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password || (u.port && !["80", "443"].includes(u.port))) return null;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return isPrivate(host) ? null : u;
  if (!host.includes(".") || /\.(local|internal|localhost)$/i.test(host)) return null;
  const found = await lookup(host, { all: true });
  return found.length && !found.some((x) => isPrivate(x.address)) ? u : null;
}
