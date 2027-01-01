import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import dns from "node:dns";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { mock, test } from "node:test";
import { marked, type Tokens } from "marked";
import { cell } from "../lib/converters/pdfPage.ts";
import { readHandoff } from "../lib/studioMessages.ts";
import { planMove, readOldDocs } from "../lib/studioStore.ts";
import { fits, mdNames } from "../lib/files.ts";
import { detectSensitiveData, redactSensitiveData } from "../lib/redactor.ts";
import { readTranscript, transcriptMarkdown, videoId } from "../lib/transcript.ts";
import { openPublic, publicUrl } from "../lib/safeUrl.ts";

test("a ZIP keeps every file", () => {
  assert.deepEqual(mdNames(["a.pdf", "a.docx", "b.csv", "A.pdf", "a (pdf).txt"]), ["a (pdf).md", "a (docx).md", "b.md", "A (pdf) 2.md", "a (pdf) 3.md"]);
  const names = mdNames(["x.pdf", "x.pdf", "x.pdf", "x", ".env"]); assert.equal(new Set(names.map((n) => n.toLowerCase())).size, 5);
});
test("only the files a tool takes", () => { assert.ok(fits("A.PDF", ".pdf")); assert.ok(!fits("a.png", ".pdf,.docx")); assert.ok(!fits("pdf", ".pdf")); });
test("nothing of a card, phone or ID is left behind", () => {
  for (const n of ["4111 1111 1111 1111", "4111-1111-1111-1111", "4111111111111111", "3782 822463 10005", "6521 1234 5678 9012", "1234 5678 9012", "+91 98765 43210", "9876543210", "ABCDE1234F", "123-45-6789", "50100234567891"]) {
    const { redactedText, items } = redactSensitiveData(`Pay to ${n} today`);
    assert.doesNotMatch(redactedText, /\d/, `${n} -> ${redactedText}`); assert.equal(items.length, 1, n);
  }
  const r = redactSensitiveData("Mail a@b.co or c@d.in, card 4111 1111 1111 1111, call 98765 43210"); assert.equal(r.total, 4); assert.doesNotMatch(r.redactedText, /@|\d/);
  assert.equal(detectSensitiveData("Room 12, floor 3, 2026-12-30").total, 0);
});
test("transcripts from the panel, srt and vtt", () => {
  const panel = readTranscript("0:00\nHello there\n0:04\n4 seconds\nsecond line\n1:02\n1 minute, 2 seconds\nnext minute\n1:00:05\nan hour in"); assert.deepEqual(panel, [{ start: 0, text: "Hello there" }, { start: 4, text: "second line" }, { start: 62, text: "next minute" }, { start: 3605, text: "an hour in" }]);
  assert.deepEqual(readTranscript("1\n00:00:01,000 --> 00:00:03,000\nनमस्ते\n\n2\n00:00:05,500 --> 00:00:07,000\n<i>two</i>\nlines"), [{ start: 1, text: "नमस्ते" }, { start: 5, text: "two lines" }]);
  assert.deepEqual(readTranscript("WEBVTT\nKind: captions\n\n00:01.000 --> 00:03.000 align:start\nhi"), [{ start: 1, text: "hi" }]);
  assert.deepEqual(readTranscript("[00:12] - same line"), [{ start: 12, text: "same line" }]); assert.equal(readTranscript("no times\nat all")[0].text, "no times at all"); assert.equal(readTranscript(" \n").length, 0);
  assert.match(transcriptMarkdown(panel, { title: "T", author: "C" }), /# T\n\n- \*\*Channel\*\*: C\n\n## Transcript\n\n### \[00:00\]\n\nHello there second line\n\n### \[01:00\]\n\nnext minute\n\n### \[1:00:00\]/);
  for (const u of ["https://youtu.be/jNQXAC9IVRw?t=3", "https://www.youtube.com/watch?app=x&v=jNQXAC9IVRw", "https://m.youtube.com/shorts/jNQXAC9IVRw"]) assert.equal(videoId(u), "jNQXAC9IVRw"); assert.equal(videoId("https://example.com/watch?v=jNQXAC9IVRw"), null);
});
test("the server opens public pages only", async () => {
  for (const u of ["http://127.0.0.1/", "http://169.254.169.254/latest", "http://10.0.0.2", "http://[::1]/", "http://localhost/", "file:///etc/passwd", "http://2130706433/", "http://a:b@example.com/", "http://example.com:8080/", "http://[::ffff:7f00:1]/", "http://[fec0::1]/", "http://[2002:7f00:1::]/", "nonsense"]) assert.equal(await publicUrl(u), null, u);
  assert.ok(await publicUrl("https://1.1.1.1/"));
});
test("a name that turns private after the check is not opened", async () => {
  let asked = 0; const inside = http.createServer((_, answer) => { asked++; answer.end("secret"); }); await new Promise<void>((done) => inside.listen(0, "127.0.0.1", done));
  const url = new URL(`http://rebind.example:${(inside.address() as AddressInfo).port}/`);
  // the name server gives a public address for the check, and our own machine for the connection
  const check = mock.method(dns.promises, "lookup", async () => [{ address: "93.184.216.34", family: 4 }]);
  const connect = mock.method(dns, "lookup", (_: string, options: dns.LookupAllOptions, done: (e: null, a: dns.LookupAddress[]) => void) => done(null, [{ address: "127.0.0.1", family: 4 }]));
  try {
    assert.ok(await publicUrl("http://rebind.example/"));
    await assert.rejects(openPublic(url, {}, AbortSignal.timeout(3000)), { code: "EPRIVATE" });
    assert.equal(asked, 0); assert.equal(connect.mock.callCount(), 1);
  } finally { check.mock.restore(); connect.mock.restore(); inside.close(); }
});
test("a long link is read quickly", () => { const start = performance.now(); assert.equal(videoId("youtube.com/watch?a".repeat(50_000)), null); assert.ok(performance.now() - start < 500); });
test("a pipe or a backslash in a cell does not start a new column", () => {
  for (const text of ["a|b", "a\\|b", "C:\\logs\\|x", "||"]) {
    const [table] = marked.lexer(`| ${cell(text)} | end |\n| --- | --- |\n| ${cell(text)} | end |\n`) as Tokens.Table[];
    assert.deepEqual([table.header.length, table.rows[0][1].text], [2, "end"], text);
  }
});
test("only our own page and the extension inside it can hand text to Studio", () => {
  const self = { location: { origin: "https://site.example" } }, other = {} as Window;
  const from = (data: unknown, origin = self.location.origin, source: unknown = self) => readHandoff({ data, origin, source } as MessageEvent, self);
  const text = { type: "ILOVEMD_PREFILL_TABS", text: "# hi" };
  assert.deepEqual(from(text), { kind: "text", text: "# hi" });
  assert.equal(from(text, "https://evil.example"), null); assert.equal(from(text, undefined, other), null); assert.equal(from(text, "null", other), null);
  for (const odd of [null, "x", 5, {}, { type: "ILOVEMD_PREFILL_TABS", text: { a: 1 } }, { type: "ILOVEMD_PREFILL_RAW_HTML", data: "x" }]) assert.equal(from(odd), null);
  const page = from({ type: "ILOVEMD_PREFILL_RAW_HTML", data: { title: 7, url: "https://a.b", html: "<p>x</p>", headings: [{ level: 1e9, text: "A" }, null] } });
  assert.ok(page?.kind === "page" && page.title === "" && page.html === "<p>x</p>"); assert.deepEqual(page.headings, [{ level: 6, text: "A" }, { level: 1, text: "" }]);
});
test("no page puts HTML on screen without cleaning it", () => {
  const files = ["app", "components", "lib"].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`));
  for (const f of files) {
    const s = readFileSync(f, "utf8");
    if (f !== "app/layout.tsx") for (const m of s.matchAll(/__html:\s*([\w.]+)/g)) assert.match(m[1], /^(JSON\.stringify|htmlPreview|cardHtml)$/, f);
    assert.doesNotMatch(s, /\.(inner|outer)HTML\s*=|insertAdjacentHTML|document\.write|srcDoc/, f);
    if (/\bmarked\.parse\b/.test(s)) assert.equal(f, "lib/cleanHtml.ts");
  }
});
test("documents from the old storage are all moved, once", () => {
  assert.equal(readOldDocs(null), null); assert.equal(readOldDocs("{broken"), null); assert.equal(readOldDocs('{"a":1}'), null);
  const old = readOldDocs(JSON.stringify([{ id: "1", name: "a.md", content: "A" }, { id: "1", name: "b.md", content: "B" }, { id: 7, content: "C" }, null, { id: "9", name: "empty.md", content: "" }]))!;
  assert.equal(old.length, 4);
  const moved = planMove(old, []); assert.deepEqual(moved.map((d) => [d.name, d.content, d.order]), [["a.md", "A", 0], ["b.md", "B", 1], ["untitled.md", "C", 2], ["empty.md", "", 3]]); assert.equal(new Set(moved.map((d) => d.id)).size, 4);
  assert.deepEqual(planMove(old, moved), []);
  // an older window wrote again after the move: its newer text is kept next to ours, never over it
  const again = planMove([{ id: "1", name: "a.md", content: "A, longer" }], moved); assert.equal(again.length, 1); assert.notEqual(again[0].id, "1"); assert.equal(again[0].order, 4);
});
test("names added by hand are masked, in any script", () => {
  const r = redactSensitiveData("Asha Rao met Acme Inc. and \u0930\u093e\u092e \u0915\u0941\u092e\u093e\u0930. Asharao stayed.", { customWords: ["Asha Rao", "Acme Inc.", "\u0930\u093e\u092e \u0915\u0941\u092e\u093e\u0930"] });
  assert.equal(r.breakdown.custom, 3); assert.doesNotMatch(r.redactedText, /Asha Rao met|met Acme|\u0930\u093e\u092e \u0915\u0941\u092e\u093e\u0930\. /); assert.match(r.redactedText, /Asharao stayed/);
});
test("no claim of a certificate or of no cookies", () => {
  const files = ["app", "components", "lib"].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`));
  for (const f of files) assert.doesNotMatch(readFileSync(f, "utf8"), /GDPR VERIFIED|SOC ?2|(HIPAA|GDPR|CCPA)[\w/& ]* compliant|HIPAA-safe|zero[- ]cookie|zero data logging|zero-logging|cl100k|35%/i, f);
});
