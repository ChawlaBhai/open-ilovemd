import { marked, type Token, type Tokens } from "marked";

/** A piece of a line that has one look. */
export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  strike?: boolean;
  href?: string;
  /** a forced new line */
  br?: boolean;
  image?: { src: string; alt: string };
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", copy: "©", mdash: "—", ndash: "–", hellip: "…", rarr: "→", bull: "•" };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, name: string) => {
    if (name[0] !== "#") return NAMED[name.toLowerCase()] ?? all;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
}

/** The YAML block at the very top describes the file. It is not part of the text a reader should see. */
export function withoutFrontmatter(md: string): string {
  const m = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(md);
  if (!m) return md;
  const looksLikeYaml = m[1].split(/\r?\n/).every((l) => !l.trim() || /^\s*(#|- |[\w"'-][^:]*:(\s|$))/.test(l) || /^\s+\S/.test(l));
  return looksLikeYaml ? md.slice(m[0].length) : md;
}

export function blocksOf(md: string): Token[] {
  return marked.lexer(withoutFrontmatter(md));
}

/** Only links that lead somewhere a document can open. */
export const safeHref = (href?: string) => (href && /^(https?:|mailto:|tel:)/i.test(href) ? href : undefined);

export function runsOf(tokens: Token[] | undefined, look: Partial<Run> = {}): Run[] {
  const out: Run[] = [];
  for (const t of tokens ?? []) {
    switch (t.type) {
      case "strong": out.push(...runsOf(t.tokens, { ...look, bold: true })); break;
      case "em": out.push(...runsOf(t.tokens, { ...look, italic: true })); break;
      case "del": out.push(...runsOf(t.tokens, { ...look, strike: true })); break;
      case "link": out.push(...runsOf(t.tokens, { ...look, href: safeHref(t.href) })); break;
      case "codespan": out.push({ ...look, code: true, text: decodeEntities(t.text) }); break;
      case "br": out.push({ text: "", br: true }); break;
      case "image": out.push({ ...look, text: t.text || "image", image: { src: t.href, alt: t.text || "" } }); break;
      case "checkbox": break;
      case "html":
        if (/^<br\s*\/?>$/i.test(t.raw.trim())) out.push({ text: "", br: true });
        else { const s = decodeEntities(t.raw.replace(/<[^>]*>/g, "")); if (s) out.push({ ...look, text: s }); }
        break;
      default: {
        const inner = (t as Tokens.Text).tokens;
        if (inner?.length) out.push(...runsOf(inner, look));
        else out.push({ ...look, text: decodeEntities((t as Tokens.Text).text ?? t.raw ?? "").replace(/\s*\n\s*/g, " ") });
      }
    }
  }
  return out;
}

export const plain = (runs: Run[]) => runs.map((r) => (r.br ? "\n" : r.text)).join("");

export interface Picture { data: Uint8Array; url: string; type: "png" | "jpg"; width: number; height: number }

/** Any picture the browser can show, as a PNG or JPG. Null when the other site doesn't let us read it. */
export async function loadPicture(src: string): Promise<Picture | null> {
  if (!/^(data:image\/|https?:|blob:)/i.test(src)) return null;
  try {
    const blob = await (await fetch(src, { signal: AbortSignal.timeout(8000) })).blob();
    const at = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = at;
      await img.decode();
      const w = img.naturalWidth || 600, h = img.naturalHeight || 400, shrink = Math.min(1, 1800 / Math.max(w, h));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(w * shrink));
      canvas.height = Math.max(1, Math.round(h * shrink));
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const type = blob.type === "image/jpeg" ? "jpg" : "png";
      const url = canvas.toDataURL(type === "jpg" ? "image/jpeg" : "image/png", 0.9);
      return { url, type, width: w, height: h, data: Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0)) };
    } finally {
      URL.revokeObjectURL(at);
    }
  } catch {
    return null;
  }
}
