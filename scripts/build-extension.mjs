/**
 * Builds the Chrome extension into dist/extension (load that folder in chrome://extensions) and packs it into
 * public/extension/ilovemd-extension.zip for the download button. npm run extension
 * It uses the same converters as the site, and the address of your site from NEXT_PUBLIC_SITE_URL.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import JSZip from "jszip";

if (existsSync(".env")) process.loadEnvFile(".env");
const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const out = "dist/extension";

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync("extension", out, { recursive: true, filter: (path) => !path.endsWith(".ts") && !path.endsWith(".DS_Store") });
writeFileSync(`${out}/config.js`, `globalThis.SITE = ${JSON.stringify(site)};\n`);

const manifest = JSON.parse(readFileSync(`${out}/manifest.json`, "utf8"));
const { protocol, hostname } = new URL(site);
manifest.content_scripts[0].matches = [`${protocol}//${hostname}/online-md-editor*`];
writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 2));

await build({ entryPoints: ["extension/converters.ts"], outfile: `${out}/converters.js`, bundle: true, minify: true, format: "esm", target: "chrome120", legalComments: "linked", logLevel: "warning" });
cpSync("public/pdfjs", `${out}/pdfjs`, { recursive: true });
cpSync("public/tesseract", `${out}/tesseract`, { recursive: true });

// The licences of what is inside go along with it.
mkdirSync(`${out}/licenses`);
for (const name of ["pdfjs-dist", "mammoth", "xlsx", "papaparse", "turndown", "tesseract.js", "tesseract.js-core"]) {
  const text = readdirSync(`node_modules/${name}`).find((f) => /^licen[cs]e/i.test(f));
  if (text) cpSync(`node_modules/${name}/${text}`, `${out}/licenses/${name}.txt`);
}

const zip = new JSZip();
for (const name of readdirSync(out, { recursive: true }).sort()) if (statSync(`${out}/${name}`).isFile()) zip.file(name, readFileSync(`${out}/${name}`));
mkdirSync("public/extension", { recursive: true });
writeFileSync("public/extension/ilovemd-extension.zip", await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
console.log(`extension built for ${site}`);
