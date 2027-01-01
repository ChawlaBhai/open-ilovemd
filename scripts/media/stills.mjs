import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { article } from "./papers.mjs";

const webp = (png, to, quality = 86) => { execFileSync("cwebp", ["-quiet", "-q", String(quality), png, "-o", to]); rmSync(png); console.log(to); };
const sourceOf = png => `data:image/png;base64,${readFileSync(png).toString("base64")}`;

/** Chrome's own developer tools, attached to the tab that converts the PDF. */
export async function network({ browser }, site, port, to, paper) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 1180 }, serviceWorkers: "block" }), page = await context.newPage();
  await page.goto(`${site}/pdf-to-md`);
  const { id } = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(tab => tab.url.endsWith("/pdf-to-md"));
  const sharp = await browser.newContext({ viewport: { width: 1240, height: 740 }, deviceScaleFactor: 2 }), tools = await sharp.newPage();
  await tools.goto(`devtools://devtools/bundled/inspector.html?ws=127.0.0.1:${port}/devtools/page/${id}&panel=network`); await tools.getByText("Disable cache").click();
  await tools.mouse.move(940, 300); await tools.mouse.down(); await tools.mouse.move(540, 300, { steps: 8 }); await tools.mouse.up(); // more room for the list
  await page.bringToFront(); await page.reload(); await page.waitForTimeout(1500);
  await page.locator("input[type=file]").first().setInputFiles(paper("Week 12.pdf")); await page.waitForFunction(() => [...document.querySelectorAll("textarea")].some(t => t.value.includes("| Masala tea |"))); await page.waitForTimeout(800);
  await page.locator("textarea").first().evaluate(t => scrollTo(0, t.getBoundingClientRect().top + scrollY - 260)); await page.waitForTimeout(1200);
  await tools.bringToFront(); await tools.waitForTimeout(800); await tools.screenshot({ path: ".media/network.png" });
  await tools.mouse.click(800, 67); await tools.keyboard.type("-method:GET"); await tools.waitForTimeout(800); await tools.screenshot({ path: ".media/no-uploads.png" }); // the README says the list is empty then: look at it
  await sharp.close(); await context.close(); webp(".media/network.png", to);
}

/** The extension in Playwright's Chromium (Google Chrome no longer loads one from the command line). The page and the popup are photographed one after the other and laid together the way Chrome shows them. */
export async function extension(_, site, port, to) {
  const folder = path.resolve(".media/extension"); rmSync(folder, { recursive: true, force: true }); cpSync("dist/extension", folder, { recursive: true });
  // A click on the button in the toolbar gives the extension the right to read the page. Nobody clicks here, so this copy gets that right from its manifest.
  const manifest = JSON.parse(readFileSync(`${folder}/manifest.json`, "utf8")); manifest.host_permissions = [`${site}/*`]; writeFileSync(`${folder}/manifest.json`, JSON.stringify(manifest)); mkdirSync(".media", { recursive: true });
  const context = await chromium.launchPersistentContext("", { executablePath: process.env.CHROMIUM || chromium.executablePath(), headless: false, args: ["--headless=new", `--disable-extensions-except=${folder}`, `--load-extension=${folder}`], viewport: { width: 1240, height: 780 }, deviceScaleFactor: 2 });
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker"), id = new URL(worker.url()).host;
  const page = await context.newPage(); await page.route("**/descale-a-kettle", route => route.fulfill({ contentType: "text/html", body: article })); await page.goto(`${site}/descale-a-kettle`);
  const popup = await context.newPage(); await popup.setViewportSize({ width: 420, height: 600 }); await popup.goto(`chrome-extension://${id}/popup.html`);
  await popup.evaluate(address => { const ask = chrome.tabs.query.bind(chrome.tabs); chrome.tabs.query = () => ask({ url: address }); }, `${site}/descale-a-kettle`); // the tab under the popup
  await popup.locator("#convert-page-btn").click(); await popup.waitForFunction(() => document.querySelector("#md-textarea").value.includes("White vinegar")); await popup.mouse.move(210, 590);
  await popup.locator("#md-textarea").evaluate(t => { t.style.scrollBehavior = "auto"; const before = t.value.slice(0, t.value.lastIndexOf("# How to")).split("\n").length; t.scrollTop = before * parseFloat(getComputedStyle(t).lineHeight); }); await popup.waitForTimeout(3500);
  await page.bringToFront(); await page.screenshot({ path: ".media/page.png" }); await popup.bringToFront(); await popup.screenshot({ path: ".media/popup.png", clip: { x: 0, y: 0, width: 420, height: await popup.evaluate(() => document.body.offsetHeight) } });
  const both = await context.newPage(); await both.setContent(`<body style="margin:0;background:transparent"><div style="position:relative;width:1240px;height:780px;border-radius:14px;overflow:hidden"><img src="${sourceOf(".media/page.png")}" style="width:1240px"><img src="${sourceOf(".media/popup.png")}" style="position:absolute;right:28px;top:84px;width:500px;border-radius:10px;box-shadow:0 18px 60px #0007,0 0 0 1px #0003"></div>`);
  await both.screenshot({ path: ".media/extension.png", omitBackground: true }); await context.close(); webp(".media/extension.png", to);
}

/** The name, for the top of the README. */
export async function logo({ browser }, site) {
  const page = await browser.newPage({ viewport: { width: 1240, height: 800 }, deviceScaleFactor: 3, bypassCSP: true }); await page.goto(site); await page.addStyleTag({ content: "html,body{background:none!important}body{display:block!important}.font-black{width:max-content!important}" });
  await page.evaluate(() => document.body.replaceChildren([...document.querySelectorAll(".font-black")].find(e => /^I\s*MD$/.test(e.textContent.trim())))); await page.waitForTimeout(300);
  await page.locator(".font-black").first().screenshot({ path: "docs/media/logo.png", omitBackground: true }); await page.close(); console.log("docs/media/logo.png");
}

/** The picture people see when they share the repository: the paper on the left, what came out of it on the right. */
export async function social({ browser }, site, port, to, paper) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2 }); await page.goto(`${site}/pdf-to-md`);
  await page.locator("input[type=file]").first().setInputFiles(paper("Week 12.pdf")); await page.waitForFunction(() => [...document.querySelectorAll("textarea")].some(t => t.value.includes("| Masala tea |"))); await page.waitForTimeout(900);
  const text = await page.locator("textarea").first().inputValue(); await page.screenshot({ path: ".media/social-app.png" });
  await page.setViewportSize({ width: 1280, height: 640 }); await page.goto(site); await page.evaluate(() => document.fonts.ready);
  const lines = text.slice(text.indexOf("# Tea stall")).split("\n").filter(Boolean).slice(0, 8).join("\n\n").replace(/\|\n\n\|/g, "|\n|");
  await page.evaluate(([sheet, words, mark]) => {
    document.body.innerHTML = `<div style="position:fixed;inset:0;background:#fff;color:#000;display:grid;grid-template-columns:400px 1fr;gap:56px;padding:56px 64px;overflow:hidden"><img src="${sheet}" style="width:400px;border:2px solid #000;box-shadow:10px 10px 0 #000;rotate:-2deg;margin-top:8px"><div><div id="mark" style="zoom:1.9;display:inline-block;margin-bottom:18px"></div><p style="font:700 34px/1.2 'Space Grotesk Variable',sans-serif;margin:0 0 22px">PDF, Word and Excel to clean Markdown.<br>Nothing is uploaded.</p><pre style="font:15px/1.55 'JetBrains Mono Variable',monospace;border:2px solid #000;padding:18px 20px;margin:0;white-space:pre-wrap"></pre></div></div>`;
    document.getElementById("mark").innerHTML = mark; document.querySelector("pre").textContent = words;
  }, [sourceOf(paper("Week 12.png")), lines, await page.locator("header .font-black, nav .font-black").filter({ hasText: /^I\s*MD$/ }).first().evaluate(e => e.outerHTML)]);
  await page.waitForTimeout(500); await page.screenshot({ path: ".media/social.png" }); execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", ".media/social.png", "-vf", "scale=1280:640:flags=lanczos", "docs/media/social.png"]); await page.close(); console.log("docs/media/social.png");
}
