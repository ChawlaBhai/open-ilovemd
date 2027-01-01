/** The files in the pictures. Everybody and everything in them is invented. */
import { mkdirSync, writeFileSync } from "node:fs";
import { Document, HeadingLevel, Packer, Paragraph } from "docx";

const report = `<style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;width:210mm;height:297mm;padding:20mm;font:15px/1.5 Georgia,serif;color:#16181a;background:#fff}h1{font:800 40px/1.05 "Helvetica Neue",Arial,sans-serif;margin:0 0 14px}h2{font:700 20px/1.2 "Helvetica Neue",Arial,sans-serif;margin:26px 0 8px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{padding:10px;border:1px solid #16181a;text-align:left}th{background:#16181a;color:#fff;font:700 14px "Helvetica Neue",Arial,sans-serif}td:not(:first-child),th:not(:first-child){text-align:right}svg{width:100%;margin-top:12px}</style>
<h1>Tea stall, week 12</h1><p>A good week. Rain on Thursday brought people in, and the second kettle paid for itself.</p>
<table><tr><th>Item</th><th>Price</th><th>Sold</th><th>Total</th></tr><tr><td>Masala tea</td><td>15</td><td>1,180</td><td>17,700</td></tr><tr><td>Ginger tea</td><td>20</td><td>460</td><td>9,200</td></tr><tr><td>Lemon tea</td><td>15</td><td>210</td><td>3,150</td></tr><tr><td>Biscuits</td><td>5</td><td>900</td><td>4,500</td></tr></table>
<h2>Next week</h2><p>Buy more ginger on Monday. Ask about the broken bench.</p>
<svg viewBox="0 0 400 110"><g fill="#16181a"><rect x="0" y="60" width="40" height="50"/><rect x="60" y="45" width="40" height="65"/><rect x="120" y="52" width="40" height="58"/><rect x="240" y="38" width="40" height="72"/><rect x="300" y="26" width="40" height="84"/><rect x="360" y="34" width="40" height="76"/></g><rect x="180" y="6" width="40" height="104" fill="#047857"/></svg>`;

/** Nothing in it can reach anybody: reserved numbers, a test card, a domain made for examples. */
export const letter = `# Refund for order 1042

- Customer: Meera Example
- Email: meera@example.com
- Phone: (212) 555-0142
- Card: 4111 1111 1111 1111
- Tax ID: 000-12-3456

## What happened

The blue kettle arrived with a broken lid. Meera wants her money back on the same card, and asks us to call before noon.
`;

export const article = `<!doctype html><title>How to descale a kettle</title><style>body{margin:0;font:18px/1.6 Georgia,serif;color:#1d1d1f;background:#fbf8f2}nav{padding:16px 40px;border-bottom:1px solid #0002;font:600 15px system-ui}article{max-width:600px;margin:36px 0 36px 48px}h1{font-size:42px;line-height:1.1;margin:0 0 10px}h2{font-size:24px;margin:28px 0 6px}svg{width:100%;border-radius:6px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #0003;padding:6px;text-align:left}</style>
<nav>The Kettle Almanac</nav><article><h1>How to descale a kettle</h1><p>White flakes in the tea? That is limescale. It is harmless, and it goes away in half an hour.</p>
<svg viewBox="0 0 600 190"><rect width="600" height="190" fill="#e3b04b"/><path d="M215 165l12-95q4-26 73-26t73 26l12 95z" fill="#2b4c5e"/><path d="M382 78q52-10 44 58" fill="none" stroke="#2b4c5e" stroke-width="13"/><path d="M222 104l-44-32" stroke="#2b4c5e" stroke-width="16" stroke-linecap="round"/><circle cx="300" cy="38" r="9" fill="#2b4c5e"/></svg>
<h2>What you need</h2><table><tr><th>Thing</th><th>How much</th></tr><tr><td>White vinegar</td><td>1 cup</td></tr><tr><td>Water</td><td>1 cup</td></tr></table>
<h2>What to do</h2><ol><li>Fill the kettle and bring it to the boil.</li><li>Leave it for thirty minutes.</li><li>Empty it, rinse twice, boil fresh water once.</li></ol></article>`;

export async function makePapers(browser, dir) {
  mkdirSync(dir, { recursive: true }); const page = await browser.newPage({ viewport: { width: 794, height: 1123 } }), at = name => `${dir}/${name}`;
  await page.setContent(report); await page.pdf({ path: at("Week 12.pdf"), preferCSSPageSize: true, printBackground: true }); await page.screenshot({ path: at("Week 12.png") });
  await page.setContent("<body style='font:700 60px Arial;padding:40px'>Closed on Sunday"); await page.screenshot({ path: at("Door sign.png"), clip: { x: 0, y: 0, width: 794, height: 180 } }); await page.close();
  writeFileSync(at("Kettle notes.docx"), await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ text: "Kettle notes", heading: HeadingLevel.HEADING_1 }), new Paragraph("Descale it on the first of the month.")] }] })));
  writeFileSync(at("Cups per day.csv"), "Day,Cups\nMonday,240\nTuesday,255\nWednesday,248\n"); writeFileSync(at("Opening hours.html"), "<h1>Opening hours</h1><p>From six in the morning.</p>");
  return at;
}
