import assert from "node:assert/strict";
import { test } from "node:test";
import { jsPDF } from "jspdf";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { pageToMarkdown, piecesOf } from "../lib/converters/pdfPage.ts";

/** Draws a small PDF and reads it back the way the site does. */
async function read(draw: (d: jsPDF) => void): Promise<string> {
  const d = new jsPDF({ unit: "pt", format: "a4" });
  d.setFontSize(11);
  draw(d);
  const task = getDocument({ data: new Uint8Array(d.output("arraybuffer")), verbosity: 0 });
  const page = await (await task.promise).getPage(1);
  const md = pageToMarkdown(piecesOf((await page.getTextContent()).items));
  await task.destroy();
  return md;
}
const grid = (d: jsPDF, rows: string[][], xs: number[], y: number, step = 20) => rows.forEach((r, i) => r.forEach((c, k) => c && d.text(c, xs[k], y + i * step)));
const LEFT = ["Alpha one begins the left column and", "alpha two carries the thought along so", "alpha three keeps going to the end of", "alpha four which closes the paragraph", "alpha five adds one more line of text"];
const RIGHT = ["Omega one begins the right column and", "omega two carries another idea along", "omega three keeps going to the end of", "omega four which closes that paragraph", "omega five adds one more line of text"];

test("a table is a real table, with text around it", async () => {
  const md = await read((d) => {
    d.text("Orders of the month are listed below.", 50, 60);
    grid(d, [["Item", "Qty", "Unit price", "Note"], ["Tea", "20", "10.50", "hot"], ["Coffee | dark", "5", "120.00", ""], ["Sugar", "100", "3.25", "brown"]], [50, 180, 260, 380], 100);
    d.text("Thank you for your order.", 50, 210);
  });
  assert.equal(md, "Orders of the month are listed below.\n\n| Item | Qty | Unit price | Note |\n| --- | --- | --- | --- |\n| Tea | 20 | 10.50 | hot |\n| Coffee \\| dark | 5 | 120.00 |  |\n| Sugar | 100 | 3.25 | brown |\n\nThank you for your order.");
});
test("right-aligned numbers, an empty first cell and wrapped cells keep their columns", async () => {
  const md = await read((d) => {
    grid(d, [["Name", "Role"], ["Asha", "Lead"], ["Ravi", "Design"]], [50, 200], 100, 30);
    [["Total", 100], ["1,20,000", 130], ["9", 160]].forEach(([t, y]) => d.text(String(t), 420, Number(y), { align: "right" }));
    d.text("and research", 200, 173);
    d.text("400", 420, 203, { align: "right" }); d.text("Nobody", 200, 203);
  });
  assert.equal(md, "| Name | Role | Total |\n| --- | --- | --- |\n| Asha | Lead | 1,20,000 |\n| Ravi | Design and research | 9 |\n|  | Nobody | 400 |");
});
test("two columns are read one after the other, under a full-width title", async () => {
  for (const shift of [0, 6]) {
    const md = await read((d) => {
      d.setFontSize(20); d.text("A title over both of the columns here", 50, 60); d.setFontSize(11);
      LEFT.forEach((t, i) => d.text(t, 50, 100 + i * 14)); RIGHT.forEach((t, i) => d.text(t, 310, 100 + shift + i * 14));
    });
    assert.equal(md, `# A title over both of the columns here\n\n${LEFT.join(" ")}\n\n${RIGHT.join(" ")}`, `shift ${shift}`);
  }
});
test("columns, then a full-width table, then columns", async () => {
  const md = await read((d) => {
    LEFT.forEach((t, i) => d.text(t, 50, 60 + i * 14)); RIGHT.forEach((t, i) => d.text(t, 310, 60 + i * 14));
    grid(d, [["Year", "Users", "Cost", "Net"], ["2025", "10", "4", "6"], ["2026", "30", "9", "21"]], [50, 180, 330, 450], 160);
    LEFT.forEach((t, i) => d.text(t.toUpperCase().slice(0, 28), 50, 240 + i * 14)); RIGHT.forEach((t, i) => d.text(t.toUpperCase().slice(0, 28), 310, 240 + i * 14));
  });
  const order = ["Alpha one", "alpha five", "Omega one", "omega five", "| Year | Users | Cost | Net |\n| --- | --- | --- | --- |\n| 2025 | 10 | 4 | 6 |\n| 2026 | 30 | 9 | 21 |", "ALPHA ONE", "ALPHA FIVE", "OMEGA ONE", "OMEGA FIVE"].map((s) => md.indexOf(s));
  assert.ok(order.every((n, i) => n >= 0 && (i === 0 || n > order[i - 1])), md);
});
test("lists, single lines with gaps and plain paragraphs do not become tables", async () => {
  const md = await read((d) => {
    d.text("Date: 30 December", 50, 60); d.text("Invoice: 42", 400, 60);
    ["First point", "Second point", "Third point", "Fourth point"].forEach((t, i) => { d.text(`${i + 1}.`, 50, 100 + i * 16); d.text(t, 80, 100 + i * 16); });
    LEFT.forEach((t, i) => d.text(`${t} ${RIGHT[i]}`, 50, 200 + i * 14));
  });
  assert.doesNotMatch(md, /\|/); assert.match(md, /1\. First point\n2\. Second point\n3\. Third point/); assert.match(md, /Alpha one begins the left column and Omega one/);
});
test("words placed one by one stay together", async () => {
  const md = await read((d) => {
    let x = 50; for (const w of "Every word here is its own piece of text".split(" ")) { d.text(w, x, 60); x += d.getTextWidth(w) + 4; }
    grid(d, [["Full name", "Home town", "Age"], ["Asha Rao", "New Delhi", "31"]], [50, 200, 350], 100);
  });
  assert.equal(md, "Every word here is its own piece of text\n\n| Full name | Home town | Age |\n| --- | --- | --- |\n| Asha Rao | New Delhi | 31 |");
});
