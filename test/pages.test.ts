import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

// Reads the finished pages, so run `npm run build` first. `next build` writes every static page here.
const OUT = ".next/server/app", SITE = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const pick = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1]);

test("every sitemap address is its own canonical and has its own title", { skip: existsSync(`${OUT}/sitemap.xml.body`) ? false : "no build here" }, () => {
  const urls = pick(readFileSync(`${OUT}/sitemap.xml.body`, "utf8"), /<loc>([^<]+)<\/loc>/g);
  assert.ok(urls.length > 10);
  const titles = new Map<string, string>();
  for (const url of urls) {
    const path = url.slice(SITE.length) || "/index", html = readFileSync(`${OUT}${path}.html`, "utf8").split("</head>")[0];
    assert.deepEqual(pick(html, /<link rel="canonical" href="([^"]+)"/g), [url], url);
    assert.deepEqual(pick(html, /<meta property="og:url" content="([^"]+)"/g), [url], url);
    const t = pick(html, /<title>([^<]+)<\/title>/g);
    assert.equal(t.length, 1, url); assert.ok(!titles.has(t[0]), `${url} has the title of ${titles.get(t[0])}`); titles.set(t[0], url);
    assert.deepEqual(pick(html, /<meta property="og:title" content="([^"]+)"/g), t, url);
  }
  const lost = readFileSync(`${OUT}/_not-found.html`, "utf8").split("</head>")[0];
  assert.match(lost, /<title>Page Not Found/); assert.doesNotMatch(lost, /rel="canonical"/);
});
test("every sitemap address names itself in the source", () => {
  for (const r of pick(readFileSync("app/sitemap.ts", "utf8"), /^    "(\/?[^"]*)",$/gm)) {
    const own = ["page.tsx", "layout.tsx"].map((f) => `app${r}/${f}`).filter((f) => f !== "app/layout.tsx" && existsSync(f)).map((f) => readFileSync(f, "utf8")).join("\n");
    assert.deepEqual(pick(own, /canonical: "([^"]+)"/g), [r || "/"], r);
  }
});
