import type { jsPDF as Doc } from "jspdf";
import type { Token, Tokens } from "marked";
import { blocksOf, loadPicture, plain, runsOf, type Run } from "./blocks";

const PAGE = { w: 595.28, h: 841.89, side: 48, top: 50, bottom: 52 };
const FACES = [["NotoSans-Regular", "text", "normal"], ["NotoSans-Bold", "text", "bold"], ["NotoSans-Italic", "text", "italic"], ["NotoSans-BoldItalic", "text", "bolditalic"], ["NotoSansMono-Regular", "mono", "normal"]] as const;
const fonts = new Map<string, Promise<string>>();

function font(file: string): Promise<string> {
  let f = fonts.get(file);
  if (!f) {
    f = (async () => {
      const r = await fetch(`/fonts/pdf/${file}.ttf`);
      if (!r.ok) throw new Error("font");
      const b = new Uint8Array(await r.arrayBuffer());
      let s = "";
      for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
      return btoa(s);
    })();
    f.catch(() => fonts.delete(file));
    fonts.set(file, f);
  }
  return f;
}

type Colour = [number, number, number];
interface Look { size: number; color: Colour; bold?: boolean; italic?: boolean; lead?: number }
/** One word, measured. `drawn` words use letters our fonts don't have (Hindi, Tamil, Chinese, emoji): the browser paints those, so they always look right. */
interface Word { text: string; run: Run; w: number; drawn: boolean; space: boolean }
interface Line { words: Word[]; w: number }

export async function markdownToPdfBlob(markdown: string): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc: Doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  let files: string[];
  try { files = await Promise.all(FACES.map(([f]) => font(f))); }
  catch { throw new Error("The PDF fonts couldn't load. Check your internet and try once more."); }
  FACES.forEach(([f, name, style], i) => { doc.addFileToVFS(`${f}.ttf`, files[i]); doc.addFont(`${f}.ttf`, name, style); });

  const INK: Colour = [9, 9, 11], SOFT: Colour = [82, 82, 91], BLUE: Colour = [29, 78, 216], EDGE: Colour = [200, 200, 206];
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d")!;
  let y = PAGE.top;

  const styleOf = (r: Run, l: Look) => { const b = r.bold || l.bold, i = r.italic || l.italic; return b && i ? "bolditalic" : b ? "bold" : i ? "italic" : "normal"; };
  const setFont = (r: Run, l: Look) => { doc.setFont(r.code ? "mono" : "text", r.code ? "normal" : styleOf(r, l)); doc.setFontSize(r.code ? l.size * 0.92 : l.size); };
  const known = (s: string) => {
    const meta = (doc.getFont() as unknown as { metadata: { characterToGlyph(c: number): number } }).metadata;
    for (const c of s) if (!meta.characterToGlyph(c.codePointAt(0)!)) return false;
    return true;
  };
  const cssFont = (r: Run, l: Look, k = 1) => `${r.italic || l.italic ? "italic " : ""}${r.bold || l.bold ? "700" : "400"} ${l.size * k}px "Noto Sans Devanagari","Kohinoor Devanagari","Nirmala UI",system-ui,sans-serif`;
  const measure = (text: string, run: Run, l: Look): { w: number; drawn: boolean } => {
    setFont(run, l);
    if (known(text)) return { w: doc.getTextWidth(text), drawn: false };
    pen.font = cssFont(run, l);
    return { w: pen.measureText(text).width, drawn: true };
  };
  const letters = (s: string) => ("Segmenter" in Intl ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s), (x) => x.segment) : Array.from(s));

  /** Breaks runs into lines no wider than `max`. */
  function wrap(runs: Run[], max: number, l: Look): Line[] {
    const lines: Line[] = [];
    let line: Line = { words: [], w: 0 };
    const end = () => {
      while (line.words.length && line.words[line.words.length - 1].space) line.w -= line.words.pop()!.w;
      lines.push(line); line = { words: [], w: 0 };
    };
    const put = (word: Word) => { line.words.push(word); line.w += word.w; };
    // Pieces that touch (a word, then a comma in another style) stay on one line.
    let chunk: Word[] = [];
    const flush = () => {
      if (!chunk.length) return;
      const w = chunk.reduce((s, x) => s + x.w, 0);
      if (line.w + w > max && line.words.length) end();
      if (w <= max) chunk.forEach(put);
      else for (const piece of chunk) {
        let part = "", m = { w: 0, drawn: piece.drawn };
        for (const g of letters(piece.text)) {
          const next = measure(part + g, piece.run, l);
          if (part && line.w + next.w > max) { put({ ...piece, text: part, ...m }); end(); part = g; m = measure(g, piece.run, l); }
          else { part += g; m = next; }
        }
        if (part) put({ ...piece, text: part, ...m });
      }
      chunk = [];
    };
    for (const run of runs) {
      if (run.br) { flush(); end(); continue; }
      for (const part of run.text.replace(/\t/g, "    ").split(/([ \n]+)/)) {
        if (!part) continue;
        if (/^[ \n]+$/.test(part)) { flush(); if (line.words.length) { const m = measure(" ", run, l); put({ text: " ", run, ...m, space: true }); } }
        else chunk.push({ text: part, run, ...measure(part, run, l), space: false });
      }
    }
    flush();
    if (line.words.length || !lines.length) end();
    return lines;
  }

  /** Lets the browser write the word, four times larger than it is shown. */
  function paint(text: string, run: Run, l: Look, color: Colour, x: number, base: number, w: number) {
    const k = 4, up = l.size * 1.25, down = l.size * 0.55, pad = 1.5;
    canvas.width = Math.ceil((w + pad * 2) * k); canvas.height = Math.ceil((up + down) * k);
    pen.font = cssFont(run, l, k); pen.fillStyle = `rgb(${color.join(",")})`; pen.textBaseline = "alphabetic";
    pen.fillText(text, pad * k, up * k);
    doc.addImage(canvas.toDataURL("image/png"), "PNG", x - pad, base - up, w + pad * 2, up + down, `${text}|${color}|${cssFont(run, l)}`, "FAST");
  }

  function drawLine(line: Line, x: number, base: number, l: Look) {
    let at = x;
    for (let i = 0; i < line.words.length; i++) {
      const { run } = line.words[i];
      let { text, w } = line.words[i];
      const { drawn } = line.words[i];
      // Neighbours with the same look are written in one go: words stay whole when the text is copied.
      while (i + 1 < line.words.length && line.words[i + 1].run === run && (line.words[i + 1].drawn === drawn || line.words[i + 1].space)) {
        const nx = line.words[i + 1];
        if (drawn && nx.space && !(line.words[i + 2]?.drawn && line.words[i + 2].run === run)) break;
        text += nx.text; w += nx.w; i++;
      }
      const color = run.href ? BLUE : l.color;
      if (run.code && text.trim()) { doc.setFillColor(241, 241, 243); doc.rect(at - 1.5, base - l.size * 0.95, w + 3, l.size * 1.3, "F"); }
      if (drawn) paint(text, run, l, color, at, base, w);
      else { setFont(run, l); doc.setTextColor(...color); doc.text(text, at, base); }
      doc.setDrawColor(...color); doc.setLineWidth(0.6);
      if (run.href) { doc.line(at, base + 1.8, at + w, base + 1.8); doc.link(at, base - l.size, w, l.size * 1.35, { url: run.href }); }
      if (run.strike) doc.line(at, base - l.size * 0.3, at + w, base - l.size * 0.3);
      at += w;
    }
  }

  const room = (h: number) => { if (y + h > PAGE.h - PAGE.bottom && y > PAGE.top) { doc.addPage(); y = PAGE.top; } };
  const lead = (l: Look) => l.size * (l.lead ?? 1.5);

  async function flow(runs: Run[], x: number, w: number, l: Look) {
    let part: Run[] = [];
    const write = () => {
      if (!part.some((r) => r.br || r.text.trim())) { part = []; return; }
      for (const line of wrap(part, w, l)) { room(lead(l)); drawLine(line, x, y + l.size, l); y += lead(l); }
      part = [];
    };
    for (const r of runs) {
      if (!r.image) { part.push(r); continue; }
      const p = await loadPicture(r.image.src);
      if (!p) { part.push({ ...r, image: undefined, href: /^https?:/i.test(r.image.src) ? r.image.src : undefined }); continue; }
      write();
      const k = Math.min(1, w / (p.width * 0.75), 520 / (p.height * 0.75)), iw = p.width * 0.75 * k, ih = p.height * 0.75 * k;
      room(ih + 6); doc.addImage(p.url, p.type === "jpg" ? "JPEG" : "PNG", x, y, iw, ih, undefined, "FAST"); y += ih + 8;
    }
    write();
  }

  const BODY: Look = { size: 10.5, color: INK };
  const HEAD = [22, 17, 14, 12, 11, 10.5];

  async function list(t: Tokens.List, x: number, w: number, l: Look, depth: number) {
    const marks = t.items.map((it, i) => (it.task ? (it.checked ? "☑" : "☐") : t.ordered ? `${(Number(t.start) || 1) + i}.` : ["•", "◦", "▪"][depth % 3]));
    const mark: Run = { text: "" }, gap = Math.max(16, ...marks.map((m) => measure(m, mark, l).w + 7));
    for (let i = 0; i < t.items.length; i++) {
      room(lead(l));
      const m = measure(marks[i], mark, l);
      drawLine({ w: m.w, words: [{ text: marks[i], run: mark, ...m, space: false }] }, x + gap - 7 - m.w, y + l.size, l);
      const from = y, page = doc.getNumberOfPages();
      await blocks(t.items[i].tokens.filter((b) => b.type !== "space" && b.type !== "checkbox"), x + gap, w - gap, l, depth + 1, true);
      if (y === from && doc.getNumberOfPages() === page) y += lead(l);
      y += 2;
    }
  }

  function table(t: Tokens.Table, x: number, w: number) {
    const l: Look = { size: 9, color: INK, lead: 1.42 }, h: Look = { ...l, bold: true, color: [255, 255, 255] }, pad = 6, n = t.header.length || 1;
    const all = [t.header, ...t.rows].map((r) => t.header.map((_, i) => runsOf(r[i]?.tokens)));
    const wide = t.header.map((_, i) => Math.max(...all.map((r, k) => measure(plain(r[i]).slice(0, 400), {} as Run, k ? l : h).w)) + pad * 2 + 1);
    const least = t.header.map((_, i) => Math.min(w / n, Math.max(...all.map((r, k) => Math.max(0, ...plain(r[i]).split(/\s+/).map((s) => measure(s, {} as Run, k ? l : h).w)))) + pad * 2 + 1));
    const total = wide.reduce((a, b) => a + b, 0), floor = least.reduce((a, b) => a + b, 0), over = wide.reduce((s, v, i) => s + Math.max(0, v - least[i]), 0) || 1;
    const cols = total <= w ? wide.map((v) => (v * w) / total) : wide.map((v, i) => least[i] + ((w - floor) * Math.max(0, v - least[i])) / over);
    const row = (cells: Run[][], head: boolean) => {
      const look = head ? h : l, step = lead(look), lines = cells.map((c, i) => wrap(c, cols[i] - pad * 2, look));
      const count = Math.max(...lines.map((c) => c.length));
      for (let from = 0; from < count;) {
        const left = PAGE.h - PAGE.bottom - y - pad * 2;
        let fit = Math.min(count - from, Math.floor(left / step));
        if (fit < Math.min(count - from, 12)) { doc.addPage(); y = PAGE.top; if (!head) row(all[0], true); fit = Math.min(count - from, Math.floor((PAGE.h - PAGE.bottom - y - pad * 2) / step)); }
        fit = Math.max(1, fit);
        const height = fit * step + pad * 2 - 3;
        let cx = x;
        cols.forEach((cw, i) => {
          doc.setDrawColor(...EDGE); doc.setLineWidth(0.6);
          if (head) { doc.setFillColor(...INK); doc.rect(cx, y, cw, height, "F"); } else doc.rect(cx, y, cw, height, "S");
          lines[i].slice(from, from + fit).forEach((ln, k) => {
            const shift = t.align[i] === "right" ? cw - pad * 2 - ln.w : t.align[i] === "center" ? (cw - pad * 2 - ln.w) / 2 : 0;
            drawLine(ln, cx + pad + shift, y + pad + k * step + look.size - 1, look);
          });
          cx += cw;
        });
        y += height; from += fit;
      }
    };
    all.forEach((r, i) => row(r, i === 0));
    y += 12;
  }

  function code(text: string, x: number, w: number) {
    const l: Look = { size: 9, color: [39, 39, 42], lead: 1.45 }, step = lead(l), run: Run = { text: "" };
    doc.setFont("mono", "normal"); doc.setFontSize(l.size);
    const per = Math.max(8, Math.floor((w - 20) / doc.getTextWidth("0"))), lines: string[] = [];
    for (const raw of text.replace(/\t/g, "    ").split("\n")) { const g = letters(raw); for (let i = 0; i === 0 || i < g.length; i += per) lines.push(g.slice(i, i + per).join("")); }
    const box = (h: number) => { doc.setFillColor(244, 244, 245); doc.rect(x, y, w, h + 0.4, "F"); doc.setFillColor(...INK); doc.rect(x, y, 2, h + 0.4, "F"); };
    room(step * Math.min(lines.length, 4) + 14);
    box(7); y += 7;
    for (const s of lines) {
      if (y + step > PAGE.h - PAGE.bottom) { doc.addPage(); y = PAGE.top; }
      box(step);
      doc.setFont("mono", "normal"); doc.setFontSize(l.size);
      if (known(s)) { doc.setTextColor(...l.color); doc.text(s, x + 11, y + l.size + 1); }
      else { pen.font = cssFont(run, l); paint(s, run, l, l.color, x + 11, y + l.size + 1, pen.measureText(s).width); }
      y += step;
    }
    box(7); y += 7 + 10;
  }

  async function blocks(tokens: Token[], x: number, w: number, l: Look, depth = 0, tight = false): Promise<void> {
    for (const t of tokens) {
      switch (t.type) {
        case "space": case "def": break;
        case "heading": {
          const look: Look = { size: HEAD[Math.min(t.depth, 6) - 1], color: l.color, bold: true, lead: 1.3 };
          if (y > PAGE.top) y += look.size * 0.6;
          room(lead(look) + 34);
          await flow(runsOf(t.tokens), x, w, look);
          if (t.depth <= 2) { doc.setDrawColor(...(t.depth === 1 ? INK : EDGE)); doc.setLineWidth(t.depth === 1 ? 1.4 : 0.7); doc.line(x, y + 3, x + w, y + 3); y += 5; }
          y += 7;
          break;
        }
        case "list": await list(t as Tokens.List, x, w, l, depth); y += tight ? 0 : 7; break;
        case "table": table(t as Tokens.Table, x, w); break;
        case "code": code(t.text, x, w); break;
        case "hr": room(18); doc.setDrawColor(...EDGE); doc.setLineWidth(0.8); doc.line(x, y + 7, x + w, y + 7); y += 18; break;
        case "blockquote": {
          room(lead(l) + 4);
          const from = y, page = doc.getNumberOfPages();
          await blocks(t.tokens ?? [], x + 14, w - 14, { ...l, color: SOFT, italic: true }, depth);
          const last = doc.getNumberOfPages();
          doc.setFillColor(...INK);
          for (let p = page; p <= last; p++) { doc.setPage(p); const a = p === page ? from : PAGE.top, b = p === last ? y - 6 : PAGE.h - PAGE.bottom; if (b > a) doc.rect(x, a, 2.4, b - a, "F"); }
          doc.setPage(last); y += 4;
          break;
        }
        case "html": { const s = plain(runsOf([t])).replace(/\s+/g, " ").trim(); if (s) { await flow([{ text: s }], x, w, l); y += 6; } break; }
        default: await flow(runsOf((t as Tokens.Paragraph).tokens ?? [t]), x, w, l); y += tight ? 1 : 7;
      }
    }
  }

  await blocks(blocksOf(markdown), PAGE.side, PAGE.w - PAGE.side * 2, BODY);
  return doc.output("blob");
}
