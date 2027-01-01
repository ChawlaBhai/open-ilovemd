/** Turns the loose pieces of text on one PDF page into Markdown: columns are read one after another, tables become real tables. */

export interface PdfPiece { str: string; x: number; y: number; fontSize: number; width: number }

/** Neighbouring pieces on one line with no wide gap between them: a sentence, or one table cell. */
interface Cell { text: string; x0: number; x1: number; fontSize: number }
interface Line { y: number; fontSize: number; cells: Cell[] }

const SAME_LINE = 3.5;
const LIST_MARK = /^(?:[\u2022\u25cf\u25cb\u25aa\u25e6\-*\u2013]|\(?(?:\d{1,3}|[a-zA-Z])[.)])$/;

const middle = (n: number[]) => [...n].sort((a, b) => a - b)[Math.floor(n.length / 2)] ?? 0;

/** What pdf.js calls text items, cleaned. */
export function piecesOf(items: unknown[]): PdfPiece[] {
  return (items as { str?: string; transform?: number[]; height?: number; width?: number }[]).flatMap((item) => {
     
    const str = (item.str || "").normalize("NFKC").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, "").trim();
    if (!str) return [];
    const t = item.transform, round = (n: number) => Math.round(n * 10) / 10;
    return [{ str, x: round(t ? t[4] : 0), y: round(t ? t[5] : 0), fontSize: round(item.height || (t ? Math.abs(t[0] || t[3] || 12) : 12)), width: item.width || 0 }];
  });
}

function linesOf(pieces: PdfPiece[]): Line[] {
  const rows: PdfPiece[][] = [];
  let y = Infinity;
  for (const p of [...pieces].sort((a, b) => b.y - a.y)) {
    if (y - p.y > SAME_LINE) { rows.push([]); y = p.y; }
    rows[rows.length - 1].push(p);
  }
  return rows.map((row) => {
    row.sort((a, b) => a.x - b.x);
    const cells: Cell[] = [];
    for (const p of row) {
      const last = cells[cells.length - 1], x1 = p.x + p.width;
      if (last && (p.x - last.x1 <= Math.max(p.fontSize, 7) || LIST_MARK.test(last.text))) {
        last.text = `${last.text} ${p.str}`;
        last.x1 = Math.max(last.x1, x1);
        last.fontSize = Math.max(last.fontSize, p.fontSize);
      } else cells.push({ text: p.str, x0: p.x, x1, fontSize: p.fontSize });
    }
    return { y: row[0].y, fontSize: Math.max(...cells.map((c) => c.fontSize)), cells };
  });
}

/** Sentences fill their column. Table cells are short and leave most of it empty. */
function readsAsText(cells: Cell[]): boolean {
  if (cells.length < 3) return false;
  const width = Math.max(...cells.map((c) => c.x1)) - Math.min(...cells.map((c) => c.x0));
  return middle(cells.map((c) => c.text.length)) >= 18 && middle(cells.map((c) => c.x1 - c.x0)) >= width * 0.55;
}

/** Splits a page with text columns into the parts a person reads one after another. A page without them is one part. */
function readingOrder(pieces: PdfPiece[], depth = 0): PdfPiece[][] {
  if (pieces.length < 6 || depth > 3) return [pieces];
  const lines = linesOf(pieces), cells = lines.flatMap((l) => l.cells.map((c) => ({ ...c, y: l.y })));
  const left = Math.min(...cells.map((c) => c.x0)), right = Math.max(...cells.map((c) => c.x1)), width = right - left;

  let best: { at: number; score: number } | null = null;
  for (const at of new Set(cells.map((c) => c.x0 - 1))) {
    if (at < left + width * 0.2 || at > left + width * 0.8) continue;
    const l = cells.filter((c) => c.x1 <= at), r = cells.filter((c) => c.x0 >= at), across = cells.length - l.length - r.length;
    if (across > cells.length * 0.35 || !readsAsText(l) || !readsAsText(r)) continue;
    // The lines right of the gap start at the gap.
    const score = r.filter((c) => c.x0 - at < 4).length - across;
    if (score > (best?.score ?? 0)) best = { at, score };
  }
  if (!best) return [pieces];
  const { at } = best;

  // A title or a table over the full width ends the columns above it, and new ones start below.
  const tableRow = (l: Line) => l.cells.length >= 3 && middle(l.cells.map((c) => c.text.length)) < 18;
  const wide = new Set(lines.filter((l, i) => l.cells.some((c) => c.x0 < at && c.x1 > at) || (tableRow(l) && [lines[i - 1], lines[i + 1]].some((n) => n && tableRow(n)))));
  const parts: PdfPiece[][] = [];
  let band: PdfPiece[] = [], full: PdfPiece[] = [];
  const endBand = () => {
    if (!band.length) return;
    const l = band.filter((p) => p.x + p.width / 2 < at), r = band.filter((p) => p.x + p.width / 2 >= at);
    for (const side of [l, r]) if (side.length) parts.push(...readingOrder(side, depth + 1));
    band = [];
  };
  const endFull = () => { if (full.length) parts.push(full); full = []; };
  for (const line of lines) {
    const own = pieces.filter((p) => p.y <= line.y && line.y - p.y <= SAME_LINE);
    if (wide.has(line)) { endBand(); full.push(...own); } else { endFull(); band.push(...own); }
  }
  endBand(); endFull();
  return parts;
}

interface Column { x0: number; x1: number }
const overlap = (c: Cell, k: Column) => Math.min(c.x1, k.x1) - Math.max(c.x0, k.x0);
function columnOf(c: Cell, columns: Column[]): number {
  let at = 0, most = -Infinity;
  columns.forEach((k, i) => { const o = overlap(c, k); if (o > most) { most = o; at = i; } });
  return at;
}

/** The columns shared by these rows, or null when they don't line up. */
function columnsOf(rows: Line[]): Column[] | null {
  const counts = rows.map((r) => r.cells.length), n = counts.reduce((a, b) => (counts.filter((c) => c === b).length > counts.filter((c) => c === a).length ? b : a), counts[0]);
  const full = rows.filter((r) => r.cells.length === n);
  const columns = Array.from({ length: n }, (_, i) => ({ x0: Math.min(...full.map((r) => r.cells[i].x0)), x1: Math.max(...full.map((r) => r.cells[i].x1)) }));
  for (let i = 1; i < n; i++) if (columns[i].x0 <= columns[i - 1].x1) return null;
  return columns;
}

/** How many lines from `at` form a table, with its columns. Two lines like "Date: ...   No: ..." are not a table yet. */
function tableAt(lines: Line[], at: number): { count: number; columns: Column[]; rows: string[][] } | null {
  if (lines[at].cells.length < 2) return null;
  let end = at, columns: Column[] | null = null;
  const rows: Line[] = [];
  for (let i = at; i < lines.length; i++) {
    const line = lines[i];
    if (i > at && lines[i - 1].y - line.y > Math.max(40, line.fontSize * 4)) break;
    if (line.cells.length < 2) {
      // One cell: the rest of a cell above, or a row with one value. Only inside one column, and only with the table going on or close below.
      if (!columns) break;
      const c = line.cells[0], at = columnOf(c, columns), k = columns[at], next = lines[i + 1];
      const limit = columns[at + 1]?.x0 ?? k.x0 + Math.max(120, (k.x1 - k.x0) * 1.5);
      const near = lines[i - 1].y - line.y <= line.fontSize * 1.5, inside = c.x0 >= k.x0 - 3 && c.x1 < limit;
      if (!inside || !(next?.cells.length > 1 || (near && c.x0 > columns[0].x1))) break;
      rows.push(line); end = i;
      continue;
    }
    const next = columnsOf([...rows.filter((r) => r.cells.length > 1), line]);
    if (!next) break;
    columns = next; rows.push(line); end = i;
  }
  const real = rows.filter((r) => r.cells.length > 1).length;
  while (rows.length && rows[rows.length - 1].cells.length < 2 && rows[rows.length - 1].cells[0].x0 <= columns![0].x1) { rows.pop(); end--; }
  const pairs = columns?.length === 2 && rows.some((r) => r.cells.some((c) => c.text.includes(":")));
  if (!columns || columns.length < 2 || real < (pairs ? 3 : 2)) return null;

  const gaps = rows.slice(1).map((r, i) => rows[i].y - r.y), usual = middle(gaps);
  const out: string[][] = [];
  rows.forEach((r, i) => {
    const row = columns!.map(() => "");
    for (const c of r.cells) { const k = columnOf(c, columns!); row[k] = row[k] ? `${row[k]} ${c.text}` : c.text; }
    // A line close under the last one with an empty first column is the wrapped rest of its cells.
    const wrapped = i > 0 && !row[0] && gaps[i - 1] <= r.fontSize * 1.5 && (gaps[i - 1] < usual * 0.9 || r.cells.length < columns!.length);
    if (wrapped) row.forEach((v, k) => { if (v) out[out.length - 1][k] = `${out[out.length - 1][k]} ${v}`.trim(); });
    else out.push(row);
  });
  return out.length > 1 ? { count: end - at + 1, columns, rows: out } : null;
}

/** Text inside a Markdown table: on one line, and a | in it does not start a new column. Backslashes before it are doubled, or they would undo its own. */
export const cell = (text: string) => text.replace(/\s+/g, " ").replace(/(\\*)\|/g, "$1$1\\|").trim();

export function pageToMarkdown(pieces: PdfPiece[]): string {
  if (!pieces.length) return "";
  const usual = middle(pieces.map((p) => p.fontSize)) || 12;
  let md = "";
  for (const part of readingOrder(pieces)) {
    const lines = linesOf(part);
    let prevY: number | null = null;
    if (md) md += "\n\n";
    for (let i = 0; i < lines.length; i++) {
      const table = tableAt(lines, i);
      if (table) {
        const row = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |\n`;
        md = `${md.trimEnd()}\n\n${row(table.rows[0])}${row(table.rows[0].map(() => "---"))}${table.rows.slice(1).map(row).join("")}\n`;
        i += table.count - 1;
        prevY = null;
        continue;
      }
      const line = lines[i], text = line.cells.map((c) => c.text).join(" ").replace(/\s+/g, " ").trim();
      if (!text) continue;
      if (prevY !== null && prevY - line.y > Math.max(16, line.fontSize * 1.7)) md += "\n\n";
      if (line.fontSize >= usual * 1.35) md += `\n\n# ${text.replace(/^#+\s*/, "")}\n\n`;
      else if (line.fontSize >= usual * 1.15) md += `\n\n## ${text.replace(/^#+\s*/, "")}\n\n`;
      else if (/^[\u2022\u25cf\u25cb\u25aa\-*]\s+/.test(text)) md += `\n- ${text.replace(/^[\u2022\u25cf\u25cb\u25aa\-*]\s+/, "")}`;
      else if (/^\d+[.)]\s+/.test(text)) md += `\n${text}`;
      else md += md === "" || md.endsWith("\n") ? text : ` ${text}`;
      prevY = line.y;
    }
  }
  return md.replace(/\n{3,}/g, "\n\n").trim();
}
