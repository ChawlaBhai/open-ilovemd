/**
 * Runs every converter of the built site in Chrome with files made here, and checks what comes out.
 * It also writes down every request. Anything but a plain GET to this site fails the run.
 *   npm run build && npm run test:browser
 * Set CHROME to the path of a browser if Google Chrome is not installed in the usual place.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow } from "docx";
import { jsPDF } from "jspdf";
import JSZip from "jszip";
import { chromium } from "playwright-core";
import * as XLSX from "xlsx";

const out = ".test-out", site = "http://localhost:3125";
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const file = (name) => `${out}/${name}`;

// ---- sample files ----
const pdf = new jsPDF({ unit: "pt" });
pdf.setFontSize(22).text("Tea stall report", 50, 60).setFontSize(11).text("We sold 240 cups on Monday.", 50, 90);
[["Item", "Price", "Sold"], ["Masala tea", "15", "180"], ["Ginger tea", "20", "60"]].forEach((row, y) => row.forEach((t, x) => pdf.text(t, 50 + x * 150, 130 + y * 20)));
writeFileSync(file("report.pdf"), Buffer.from(pdf.output("arraybuffer")));
const locked = new jsPDF({ encryption: { userPassword: "tea", ownerPassword: "owner", userPermissions: [] } });
locked.text("The secret blend", 20, 20);
writeFileSync(file("locked.pdf"), Buffer.from(locked.output("arraybuffer")));
const cell = (t) => new TableCell({ children: [new Paragraph(t)] });
writeFileSync(file("notes.docx"), await Packer.toBuffer(new Document({ sections: [{ children: [
  new Paragraph({ text: "Kettle notes", heading: HeadingLevel.HEADING_1 }), new Paragraph("Buy a second kettle."),
  new Table({ rows: [new TableRow({ children: [cell("Part"), cell("Cost")] }), new TableRow({ children: [cell("Lid"), cell("80")] })] }),
] }] })));
const book = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Day", "Cups"], ["Monday", 240]]), "Week");
writeFileSync(file("week.xlsx"), XLSX.write(book, { type: "buffer", bookType: "xlsx" }));
writeFileSync(file("week.csv"), "Day,Cups\nMonday,240\n");
writeFileSync(file("stall.json"), JSON.stringify([{ item: "Biscuit", price: 5 }]));
writeFileSync(file("page.html"), "<h1>Opening hours</h1><p>From <b>six</b> in the morning.</p><script>document.title='ran'</script ><svg><text>drawing</text></svg><style>p{color:red}</style ><img src=x onerror=\"document.title='ran'\"><p>Closed on Mondays.</p>");
writeFileSync(file("talk.srt"), "1\n00:00:01,000 --> 00:00:03,000\nFirst boil the water\n");

// ---- the site ----
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3125"], { stdio: ["ignore", "ignore", "inherit"] });
process.on("exit", () => server.kill());
for (let tries = 0; !(await fetch(site).then((r) => r.ok, () => false)); tries++) {
  if (tries > 60 || server.exitCode !== null) { console.error("The site did not start. Run npm run build first."); process.exit(1); }
  await new Promise((r) => setTimeout(r, 500));
}
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const sent = [], problems = [];
context.on("request", (r) => {
  const url = new URL(r.url());
  if (r.method() !== "GET" || (url.protocol.startsWith("http") && url.origin !== site)) sent.push(`${r.method()} ${r.url().slice(0, 120)}`);
});
const page = await context.newPage();
page.on("pageerror", (e) => problems.push(e.message));
page.on("console", (m) => /Content[- ]Security[- ]Policy/i.test(m.text()) && problems.push(m.text().slice(0, 200)));

const picture = await context.newPage();
await picture.setContent("<body style='font:700 64px Arial;padding:40px'>Closed on Sunday</body>");
await picture.screenshot({ path: file("sign.png"), clip: { x: 0, y: 0, width: 800, height: 180 } });
await picture.close();

let failed = 0;
async function check(name, work) {
  const start = Date.now();
  try { await work(); console.log(`ok    ${name.padEnd(34)} ${Date.now() - start} ms`); }
  catch (e) { failed++; console.log(`FAIL  ${name.padEnd(34)} ${String(e.message).slice(0, 400)}`); }
}
const open = (path) => page.goto(site + path, { waitUntil: "networkidle" });
const choose = (...names) => page.locator('input[type="file"]').first().setInputFiles(names.map(file));
/** Waits until one of the text boxes on the page holds the words. */
const holds = (words) => page.waitForFunction((w) => [...document.querySelectorAll("textarea")].some((t) => t.value.includes(w)), words, { timeout: 60_000 });
const save = async (button) => { const [d] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), button.click()]); const to = file(d.suggestedFilename()); await d.saveAs(to); return readFileSync(to); };

await check("PDF with a table", async () => { await open("/pdf-to-md"); await choose("report.pdf"); await holds("| Masala tea | 15 | 180 |"); await holds("# Tea stall report"); });
await check("PDF with a password", async () => { await open("/pdf-to-md"); await choose("locked.pdf"); await page.locator('input[type="password"]').fill("tea"); await page.keyboard.press("Enter"); await holds("The secret blend"); });
await check("Word", async () => { await open("/docx-to-md"); await choose("notes.docx"); await holds("# Kettle notes"); await holds("| Lid | 80 |"); });
await check("Excel", async () => { await open("/excel-to-md"); await choose("week.xlsx"); await holds("| Monday | 240 |"); });
await check("CSV", async () => { await open("/excel-to-md"); await choose("week.csv"); await holds("| Monday | 240 |"); });
await check("JSON", async () => { await open("/json-to-md"); await choose("stall.json"); await holds("Biscuit"); });
await check("HTML", async () => { await open("/html-to-md"); await choose("page.html"); await holds("From **six** in the morning."); await holds("Closed on Mondays."); const text = await page.locator('textarea').evaluateAll((all) => all.map((t) => t.value).join()); assert.doesNotMatch(text, /document\.title|drawing|color:red/); assert.notEqual(await page.title(), "ran"); });
await check("picture, read by OCR", async () => { await open("/image-to-md"); await choose("sign.png"); await holds("Closed on Sunday"); });
await check("YouTube transcript", async () => { await open("/youtube-to-md"); await choose("talk.srt"); await holds("First boil the water"); });
await check("home page", async () => { await open("/"); await choose("notes.docx"); await holds("# Kettle notes"); });
await check("several files as a ZIP", async () => {
  await open("/batch"); await choose("report.pdf", "notes.docx", "week.csv");
  await page.getByRole("button", { name: /start batch/i }).click();
  const button = page.getByRole("button", { name: /download batch/i });
  await page.getByText("3 / 3 Done").waitFor({ timeout: 60_000 });
  const zip = await JSZip.loadAsync(await save(button));
  assert.deepEqual(Object.values(zip.files).filter((f) => !f.dir).map((f) => f.name.split("/").pop()).sort(), ["notes.md", "report.md", "week.md"]);
});
await check("Markdown to PDF", async () => { await open("/md-to-pdf"); assert.equal((await save(page.getByRole("button", { name: /export pdf document/i }))).subarray(0, 5).toString(), "%PDF-"); });
await check("Markdown to Word", async () => { await open("/md-to-docx"); const zip = await JSZip.loadAsync(await save(page.getByRole("button", { name: /export docx document/i }))); assert.ok(zip.file("word/document.xml")); });
await check("Markdown to picture", async () => { await open("/md-to-image"); assert.equal((await save(page.getByRole("button", { name: /download png/i }))).subarray(1, 4).toString(), "PNG"); });
await check("Studio hides private data", async () => {
  await open("/online-md-editor"); const box = page.locator("textarea").first(); await box.waitFor();
  await box.fill("Write to asha@example.com or call 98765 43210.");
  await page.getByRole("button", { name: /redact data/i }).first().click();
  await page.getByRole("button", { name: /redact selected/i }).click();
  await page.waitForFunction(() => { const t = document.querySelector("textarea").value; return !/asha@|98765/.test(t) && /Write to/.test(t); });
});
await browser.close();

if (problems.length) console.log("the pages complained:\n  " + [...new Set(problems)].join("\n  "));
console.log(`\n${failed} failed`);
console.log("requests that left the site or were not a plain GET:", sent.length ? "\n  " + [...new Set(sent)].join("\n  ") : "none");
process.exit(failed || sent.length || problems.length ? 1 : 0);
