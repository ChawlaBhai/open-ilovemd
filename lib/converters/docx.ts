import type { Token, Tokens } from "marked";
import { blocksOf, loadPicture, plain, runsOf, type Run } from "./blocks";

/** A real Word file: headings, lists, tables, links and pictures that Word, Google Docs and Pages can edit. */
export async function markdownToDocxBlob(markdown: string): Promise<Blob> {
  const d = await import("docx");
  type Child = InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>;
  type Bit = InstanceType<typeof d.TextRun> | InstanceType<typeof d.ExternalHyperlink> | InstanceType<typeof d.ImageRun>;
  interface Around { indent: number; quote: boolean }

  const HEADINGS = [d.HeadingLevel.HEADING_1, d.HeadingLevel.HEADING_2, d.HeadingLevel.HEADING_3, d.HeadingLevel.HEADING_4, d.HeadingLevel.HEADING_5, d.HeadingLevel.HEADING_6];
  const MONO = "Consolas", FULL = 9026;
  const lists: { reference: string; levels: object[] }[] = [];

  const text = (r: Run, over: object = {}) => new d.TextRun({
    text: r.text, bold: r.bold, italics: r.italic, strike: r.strike,
    ...(r.code ? { font: MONO, size: 20, shading: { type: d.ShadingType.CLEAR, fill: "F1F1F3", color: "auto" } } : {}),
    ...(r.href ? { style: "Hyperlink" } : {}), ...over,
  });

  async function bits(runs: Run[], over: object = {}): Promise<Bit[]> {
    const out: Bit[] = [];
    for (const r of runs) {
      if (r.br) { out.push(new d.TextRun({ break: 1 })); continue; }
      if (r.image) {
        const p = await loadPicture(r.image.src);
        if (p) {
          const k = Math.min(1, 600 / p.width, 760 / p.height);
          out.push(new d.ImageRun({ type: p.type, data: p.data, transformation: { width: Math.round(p.width * k), height: Math.round(p.height * k) }, altText: { name: r.image.alt || "image", description: r.image.alt, title: r.image.alt } }));
          continue;
        }
        const href = /^https?:/i.test(r.image.src) ? r.image.src : undefined;
        const word = text({ ...r, image: undefined, href }, over);
        out.push(href ? new d.ExternalHyperlink({ link: href, children: [word] }) : word);
        continue;
      }
      const word = text(r, over);
      out.push(r.href ? new d.ExternalHyperlink({ link: r.href, children: [word] }) : word);
    }
    return out;
  }

  const quoteLook = { border: { left: { style: d.BorderStyle.SINGLE, size: 18, color: "09090B", space: 10 } } };
  const look = (a: Around) => ({ ...(a.indent ? { indent: { left: a.indent } } : {}), ...(a.quote ? quoteLook : {}) });

  async function list(t: Tokens.List, a: Around, depth: number): Promise<Child[]> {
    const out: Child[] = [], reference = `list-${lists.length}`, left = a.indent + 500;
    lists.push({ reference, levels: [{
      level: 0, alignment: d.AlignmentType.LEFT, start: Number(t.start) || 1,
      format: t.ordered ? d.LevelFormat.DECIMAL : d.LevelFormat.BULLET,
      text: t.ordered ? "%1." : ["•", "◦", "▪"][depth % 3],
      style: { paragraph: { indent: { left, hanging: 360 } } },
    }] });
    for (const item of t.items) {
      let first = true;
      const box: Run[] = item.task ? [{ text: item.checked ? "☑ " : "☐ " }] : [];
      for (const b of item.tokens) {
        if (b.type === "space" || b.type === "checkbox") continue;
        if (first && (b.type === "text" || b.type === "paragraph")) {
          out.push(new d.Paragraph({ numbering: { reference, level: 0 }, spacing: { after: 60 }, ...(a.quote ? quoteLook : {}), children: await bits([...box, ...runsOf(b.tokens ?? [b])]) }));
        } else {
          if (first) out.push(new d.Paragraph({ numbering: { reference, level: 0 }, children: await bits(box) }));
          out.push(...(b.type === "list" ? await list(b as Tokens.List, { ...a, indent: left }, depth + 1) : await blocks([b], { ...a, indent: left })));
        }
        first = false;
      }
      if (first) out.push(new d.Paragraph({ numbering: { reference, level: 0 }, children: await bits(box) }));
    }
    return out;
  }

  async function table(t: Tokens.Table): Promise<Child[]> {
    const n = t.header.length || 1;
    const most = Array.from({ length: n }, (_, i) => Math.min(48, Math.max(6, ...[t.header, ...t.rows].map((r) => (r[i] ? plain(runsOf(r[i].tokens)).length : 0)))));
    const sum = most.reduce((x, y) => x + y, 0), widths = most.map((m) => Math.floor((FULL * m) / sum));
    const side = { style: d.BorderStyle.SINGLE, size: 4, color: "A1A1AA" };
    const row = async (cells: Tokens.TableCell[], head: boolean) => new d.TableRow({
      tableHeader: head, cantSplit: true,
      children: await Promise.all(widths.map(async (width, i) => new d.TableCell({
        width: { size: width, type: d.WidthType.DXA }, margins: { top: 70, bottom: 70, left: 110, right: 110 },
        borders: { top: side, bottom: side, left: side, right: side },
        ...(head ? { shading: { type: d.ShadingType.CLEAR, fill: "09090B", color: "auto" } } : {}),
        children: [new d.Paragraph({
          alignment: t.align[i] === "right" ? d.AlignmentType.RIGHT : t.align[i] === "center" ? d.AlignmentType.CENTER : d.AlignmentType.LEFT,
          children: await bits(cells[i] ? runsOf(cells[i].tokens) : [], head ? { bold: true, color: "FFFFFF" } : {}),
        })],
      }))),
    });
    const rows = [await row(t.header, true)];
    for (const r of t.rows) rows.push(await row(r, false));
    return [new d.Table({ rows, columnWidths: widths, width: { size: FULL, type: d.WidthType.DXA } }), new d.Paragraph({ children: [] })];
  }

  async function blocks(tokens: Token[], a: Around): Promise<Child[]> {
    const out: Child[] = [];
    for (const t of tokens) {
      switch (t.type) {
        case "space": case "def": break;
        case "heading": out.push(new d.Paragraph({ heading: HEADINGS[Math.min(t.depth, 6) - 1], ...look(a), children: await bits(runsOf(t.tokens)) })); break;
        case "list": out.push(...await list(t as Tokens.List, a, 0)); break;
        case "table": out.push(...await table(t as Tokens.Table)); break;
        case "blockquote": out.push(...await blocks(t.tokens ?? [], { indent: a.indent + 300, quote: true })); break;
        case "hr": out.push(new d.Paragraph({ children: [], border: { bottom: { style: d.BorderStyle.SINGLE, size: 6, color: "A1A1AA", space: 1 } } })); break;
        case "code":
          out.push(new d.Paragraph({
            ...look(a), spacing: { before: 120, after: 160 }, shading: { type: d.ShadingType.CLEAR, fill: "F4F4F5", color: "auto" },
            children: (t.text as string).split("\n").map((line, i) => new d.TextRun({ text: line.replace(/\t/g, "    "), font: MONO, size: 19, ...(i ? { break: 1 } : {}) })),
          }));
          break;
        case "html": {
          const s = plain(runsOf([t])).trim();
          if (s) out.push(new d.Paragraph({ ...look(a), children: await bits([{ text: s.replace(/\s+/g, " ") }]) }));
          break;
        }
        default: {
          const runs = runsOf((t as Tokens.Paragraph).tokens ?? [t]);
          if (runs.length) out.push(new d.Paragraph({ ...look(a), children: await bits(runs, a.quote ? { color: "52525B" } : {}) }));
        }
      }
    }
    return out;
  }

  const children = await blocks(blocksOf(markdown), { indent: 0, quote: false });
  const h = (size: number, before: number) => ({ run: { size, bold: true, color: "09090B", font: "Calibri" }, paragraph: { spacing: { before, after: 120 }, keepNext: true } });
  const doc = new d.Document({
    creator: "iLoveMD",
    numbering: { config: lists as never },
    styles: { default: {
      document: { run: { font: "Calibri", size: 22 }, paragraph: { spacing: { after: 140, line: 276 } } },
      heading1: h(40, 320), heading2: h(30, 280), heading3: h(26, 220), heading4: h(24, 200), heading5: h(22, 180), heading6: h(22, 180),
    } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } }, children: children.length ? children : [new d.Paragraph({ children: [] })] }],
  });
  return d.Packer.toBlob(doc);
}
