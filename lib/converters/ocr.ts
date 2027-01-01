import { ownFile } from "./ownFile";

/** Reads the words in a picture. The reader and its language data come from this site (scripts/copy-engines.mjs), about 7 MB the first time. */
export async function readPicture(image: string): Promise<string> {
  const Tesseract = (await import("tesseract.js")).default;
  const result = await Tesseract.recognize(image, "eng", {
    workerPath: ownFile("/tesseract/worker.min.js"),
    corePath: ownFile("/tesseract/tesseract-core-simd-lstm.wasm.js"),
    langPath: ownFile("/tesseract"),
    workerBlobURL: false,
    gzip: true,
  });
  return result.data.text;
}
