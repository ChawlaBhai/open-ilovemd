/**
 * Copies the readers out of node_modules into public/, so the browser gets them from this site and never from somebody else's server.
 * npm runs it after every install. The copies are not in git: package-lock.json decides which versions they are.
 */
import { cpSync, mkdirSync, rmSync } from "node:fs";

const root = new URL("../", import.meta.url);
const from = (name) => new URL(`node_modules/${name}`, root);
const to = (name) => new URL(`public/${name}`, root);
for (const folder of ["pdfjs", "tesseract"]) {
  rmSync(to(folder), { recursive: true, force: true });
  mkdirSync(to(folder), { recursive: true });
}

// PDF.js: its worker, and the character maps, fonts and decoders it asks for when a file needs them.
cpSync(from("pdfjs-dist/build/pdf.worker.min.mjs"), to("pdfjs/pdf.worker.min.mjs"));
// quickjs runs scripts inside PDFs, which this site never does.
for (const folder of ["cmaps", "standard_fonts", "wasm"]) cpSync(from(`pdfjs-dist/${folder}`), to(`pdfjs/${folder}`), { recursive: true, filter: (path) => !/quickjs/i.test(path) });

// Tesseract, and what English looks like. For another language see lib/converters/ocr.ts.
cpSync(from("tesseract.js/dist/worker.min.js"), to("tesseract/worker.min.js"));
cpSync(from("tesseract.js-core/tesseract-core-simd-lstm.wasm.js"), to("tesseract/tesseract-core-simd-lstm.wasm.js"));
cpSync(from("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"), to("tesseract/eng.traineddata.gz"));
console.log("readers copied to public/");
