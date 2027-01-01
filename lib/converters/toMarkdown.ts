import TurndownService from "turndown";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import mammoth from "mammoth";
import { pageToMarkdown, piecesOf } from "./pdfPage";
import { inExtension, ownFile } from "./ownFile";
import { readPicture } from "./ocr";

/**
 * Configure Turndown Service with GFM table support and clean formatting rules
 */
export function createTurndownService(): TurndownService {
  const turndown = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "_",
    strongDelimiter: "**",
  });

  turndown.addRule("table", {
    filter: "table",
    replacement: function (content, node) {
      const table = node as HTMLTableElement;
      const rows = Array.from(table.querySelectorAll("tr"));
      if (rows.length === 0) return "\n\n";

      let md = "\n\n";
      rows.forEach((row, rowIndex) => {
        const cells = Array.from(row.querySelectorAll("th, td"));
        const cellTexts = cells.map((c) =>
          (c.textContent || "").replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|").trim()
        );

        if (cellTexts.length === 0) return;

        md += `| ${cellTexts.join(" | ")} |\n`;

        if (rowIndex === 0) {
          md += `| ${cellTexts.map(() => "---").join(" | ")} |\n`;
        }
      });

      return md + "\n";
    },
  });

  turndown.addRule("stripUnwanted", {
    filter: function (node) {
      return ["SCRIPT", "STYLE", "NOSCRIPT", "IFRAME", "SVG"].includes(node.nodeName);
    },
    replacement: function () {
      return "";
    },
  });

  return turndown;
}

export class PdfPasswordRequiredError extends Error {
  constructor(message = "PDF is password protected") {
    super(message);
    this.name = "PdfPasswordRequiredError";
  }
}

/** Something is wrong with the file or the connection. The message is written for the person who chose the file. */
export class FileProblem extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FileProblem";
  }
}

/** What to tell the person when a conversion fails. */
export function problemText(err: unknown, name = "This file"): string {
  if (err instanceof FileProblem) return err.message;
  if (typeof navigator !== "undefined" && !navigator.onLine) return "You're offline, and this converter hasn't loaded yet. Connect once, then try again.";
  return `${name} couldn't be converted. It may be damaged, or a different kind of file than its name says.`;
}

let pdfReader: Promise<typeof import("pdfjs-dist")> | null = null;

/** Loads the PDF reader, worker included, from our own site. After this, PDFs with real text convert without internet. */
export function loadPdfReader() {
  if (!pdfReader) {
    pdfReader = (async () => {
      const lib = await import("pdfjs-dist");
      const worker = ownFile("/pdfjs/pdf.worker.min.mjs");
      if (inExtension()) lib.GlobalWorkerOptions.workerSrc = worker; // extensions may not run scripts from a blob
      else {
        const r = await fetch(`${worker}?v=${lib.version}`);
        if (!r.ok) throw new Error("worker");
        lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([await r.text()], { type: "text/javascript" }));
      }
      return lib;
    })();
    pdfReader.catch(() => { pdfReader = null; });
  }
  return pdfReader;
}

/**
 * PDF to Markdown
 * Page layout (columns, tables, headings) is in pdfPage.ts. Password-protected PDFs and scanned pages are handled here.
 */
export async function convertPdfToMarkdown(file: File, password?: string): Promise<string> {
  if (file.size === 0) throw new FileProblem(`"${file.name}" is empty (0 bytes). Download or export it again, then try once more.`);
  let pdfjsLib: any;
  try {
    pdfjsLib = await loadPdfReader();
  } catch {
    throw new FileProblem("The PDF reader couldn't load. Check your internet and try once more. Your PDF is fine.");
  }

  {
    try {
      let pdf: any;
      try {
        pdf = await pdfjsLib.getDocument({
          data: new Uint8Array(await file.arrayBuffer()),
          cMapUrl: ownFile("/pdfjs/cmaps/"),
          cMapPacked: true,
          standardFontDataUrl: ownFile("/pdfjs/standard_fonts/"),
          wasmUrl: ownFile("/pdfjs/wasm/"),
          isEvalSupported: false,
          useSystemFonts: true,
          ...(password ? { password } : {}),
        }).promise;
      } catch (docErr: any) {
        if (docErr?.name === "PasswordException") throw new PdfPasswordRequiredError();
        throw new FileProblem(`"${file.name}" is damaged or isn't really a PDF, so it can't be read. Try downloading or exporting it again.`);
      }

      let fullMarkdown = `# ${file.name.replace(/\.[^/.]+$/, "")}\n\n`;

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        // Check for embedded images
        let hasImages = false;
        try {
          const ops = await page.getOperatorList();
          for (let i = 0; i < ops.fnArray.length; i++) {
            if (
              ops.fnArray[i] === pdfjsLib.OPS.paintImageXObject ||
              ops.fnArray[i] === pdfjsLib.OPS.paintInlineImageXObject ||
              ops.fnArray[i] === pdfjsLib.OPS.paintJpegXObject
            ) {
              hasImages = true;
              break;
            }
          }
        } catch (e) {
          console.warn("Error checking image operators", e);
        }

        const items = piecesOf(textContent.items);

        // Scanned PDF page (no digital text) - Run Tesseract OCR
        if (items.length === 0) {
          let ocrText = "";
          try {
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");
            const viewport = page.getViewport({ scale: 1.5 });
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            if (context) {
              await page.render({
                canvasContext: context,
                viewport: viewport,
              }).promise;

              const pageDataUrl = canvas.toDataURL("image/png");
              ocrText = await readPicture(pageDataUrl);
            }
          } catch (ocrErr) {
            console.error("Scanned page OCR failed", ocrErr);
          }

          if (ocrText && ocrText.trim()) {
            fullMarkdown += `## Page ${pageNum} (OCR Extracted)\n\n${ocrText.trim()}\n\n---\n\n`;
          } else {
            fullMarkdown += `## Page ${pageNum}\n\n*[Scanned PDF Page — Image asset detected]*\n\n---\n\n`;
          }
          continue;
        }

        const pageMarkdown = pageToMarkdown(items);

        // Run OCR on embedded images in hybrid page if present
        let imageOcrText = "";
        if (hasImages) {
          try {
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");
            const viewport = page.getViewport({ scale: 1.5 });
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            if (context) {
              await page.render({
                canvasContext: context,
                viewport: viewport,
              }).promise;

              const pageDataUrl = canvas.toDataURL("image/png");
              imageOcrText = await readPicture(pageDataUrl);
            }
          } catch (ocrErr) {
            console.error("Hybrid page image OCR failed", ocrErr);
          }
        }

        if (pageMarkdown.trim()) {
          fullMarkdown += `## Page ${pageNum}\n\n` + pageMarkdown.trim() + "\n\n";
          if (imageOcrText && imageOcrText.trim()) {
            fullMarkdown += `\n*Embedded Images OCR Text (Fallback):*\n\`\`\`text\n${imageOcrText.trim()}\n\`\`\`\n\n`;
          }
          fullMarkdown += "---\n\n";
        }
      }

      const cleaned = cleanExtractedMarkdown(fullMarkdown);
      return cleaned;
    } catch (err: any) {
      if (err instanceof PdfPasswordRequiredError || err instanceof FileProblem) throw err;
      console.error("PDF reading stopped", err);
      throw new FileProblem(`"${file.name}" opened, but reading it stopped halfway. The file may be damaged.`);
    }
  }
}

/**
 * Word DOCX to Markdown Conversion Engine
 */
export async function convertDocxToMarkdown(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const start = new Uint8Array(arrayBuffer.slice(0, 4));
  if (start[0] === 0xd0 && start[1] === 0xcf) throw new FileProblem(`"${file.name}" is an old .doc file or is locked with a password. Open it in Word or Google Docs, save it as .docx without a password, and try that.`);
  if (start[0] !== 0x50 || start[1] !== 0x4b) throw new FileProblem(`"${file.name}" isn't a real Word .docx file. Open it in Word or Google Docs and save it as .docx.`);
  let result;
  try {
    result = await mammoth.convertToHtml({ arrayBuffer });
  } catch {
    throw new FileProblem(`"${file.name}" is damaged, so Word's text can't be read from it. Try saving it again as .docx.`);
  }
  const html = result.value;

  const turndown = createTurndownService();
  const rawMd = turndown.turndown(html);

  const md = `# ${file.name.replace(/\.[^/.]+$/, "")}\n\n` + rawMd;
  return cleanExtractedMarkdown(md);
}

/**
 * CSV to Markdown Table Conversion Engine
 */
export async function convertCsvToMarkdown(file: File | string): Promise<string> {
  const text = typeof file === "string" ? file : await file.text();
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" });

  if (!parsed.data || parsed.data.length === 0) {
    return "<!-- Empty CSV File -->";
  }

  const rows = parsed.data.filter((r) => r.some((cell) => cell && cell.trim().length > 0));
  if (rows.length === 0) return "<!-- Empty CSV Data -->";

  const header = rows[0].map((h) => h.replace(/\|/g, "\\|").trim() || "Column");
  const body = rows.slice(1);

  let mdTable = `| ${header.join(" | ")} |\n`;
  mdTable += `| ${header.map(() => "---").join(" | ")} |\n`;

  body.forEach((row) => {
    const padded = header.map((_, i) => (row[i] ? row[i].replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|").trim() : ""));
    mdTable += `| ${padded.join(" | ")} |\n`;
  });

  return mdTable;
}

/**
 * Excel XLSX to Markdown Tables Engine
 */
export async function convertExcelToMarkdown(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(arrayBuffer, { type: "array" });
  } catch (e) {
    throw new FileProblem(/password/i.test(String(e)) ? `"${file.name}" is locked with a password. Save a copy without one and try that.` : `"${file.name}" can't be read as a spreadsheet. Try saving it again as .xlsx or .csv.`);
  }

  let fullMarkdown = `# Sheet Data: ${file.name}\n\n`;

  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const csvText = XLSX.utils.sheet_to_csv(sheet);

    if (csvText.trim()) {
      fullMarkdown += `## Sheet: ${sheetName}\n\n`;
      const parsed = Papa.parse<string[]>(csvText, { skipEmptyLines: "greedy" });
      if (parsed.data && parsed.data.length > 0) {
        const rows = parsed.data.filter((r) => r.some((c) => c && c.trim().length > 0));
        if (rows.length > 0) {
          const header = rows[0].map((h) => h.replace(/\|/g, "\\|").trim() || "Header");
          const body = rows.slice(1);

          fullMarkdown += `| ${header.join(" | ")} |\n`;
          fullMarkdown += `| ${header.map(() => "---").join(" | ")} |\n`;

          body.forEach((row) => {
            const padded = header.map((_, i) => (row[i] ? row[i].replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|").trim() : ""));
            fullMarkdown += `| ${padded.join(" | ")} |\n`;
          });
          fullMarkdown += "\n\n";
        }
      }
    }
  });

  return cleanExtractedMarkdown(fullMarkdown);
}

/**
 * JSON to Markdown Conversion Engine
 */
export async function convertJsonToMarkdown(file: File | string): Promise<string> {
  const text = typeof file === "string" ? file : await file.text();
  let obj: any;
  try {
    obj = JSON.parse(text);
  } catch {
    return `<!-- Invalid JSON Format -->\n\`\`\`json\n${text}\n\`\`\``;
  }

  if (Array.isArray(obj) && obj.length > 0 && typeof obj[0] === "object" && obj[0] !== null) {
    const keys = Array.from(new Set(obj.flatMap((item) => (typeof item === "object" && item !== null ? Object.keys(item) : []))));
    if (keys.length > 0) {
      let mdTable = `| ${keys.join(" | ")} |\n`;
      mdTable += `| ${keys.map(() => "---").join(" | ")} |\n`;

      obj.forEach((item) => {
        const row = keys.map((k) => (item && item[k] !== undefined ? String(item[k]).replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|") : ""));
        mdTable += `| ${row.join(" | ")} |\n`;
      });

      return mdTable;
    }
  }

  const prettyJson = JSON.stringify(obj, null, 2);
  const keysCount = typeof obj === "object" && obj !== null ? Object.keys(obj).length : 0;

  return `### JSON Document (${keysCount} key-value nodes)\n\n\`\`\`json\n${prettyJson}\n\`\`\``;
}

/**
 * XML to Markdown Conversion Engine
 */
export async function convertXmlToMarkdown(file: File | string): Promise<string> {
  const text = typeof file === "string" ? file : await file.text();
  return `### XML Document\n\n\`\`\`xml\n${text.trim()}\n\`\`\``;
}

/**
 * HTML to Markdown Conversion Engine
 */
export async function convertHtmlToMarkdown(file: File | string): Promise<string> {
  let htmlContent = typeof file === "string" ? file : await file.text();

  htmlContent = htmlContent.replace(/<script[\s\S]*?<\/script>/gi, "")
                           .replace(/<style[\s\S]*?<\/style>/gi, "")
                           .replace(/<svg[\s\S]*?<\/svg>/gi, "");

  const turndown = createTurndownService();
  const md = turndown.turndown(htmlContent);
  return cleanExtractedMarkdown(md);
}

/** A small copy of the picture, so the Markdown stays short. */
async function compressImageToDataUrl(file: File): Promise<string> {
  if (typeof window === "undefined") return "";
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve("");
          return;
        }

        // Limit dimensions to 400px to keep base64 tag extremely small (typically ~10-25KB)
        const maxDim = 400;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to highly compressed JPEG (quality 0.5)
        const compressed = canvas.toDataURL("image/jpeg", 0.5);
        resolve(compressed);
      } catch (e) {
        console.error("Canvas compression failed", e);
        resolve("");
      } finally {
        URL.revokeObjectURL(img.src);
      }
    };
    img.onerror = () => resolve("");
  });
}

/**
 * Image to Markdown Tag Builder
 */
export async function convertImageToMarkdown(file: File): Promise<string> {
  const sizeKb = (file.size / 1024).toFixed(1);
  const fileType = file.type || "image/png";

  const dataUrl = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.readAsDataURL(file);
  });

  // Run Tesseract OCR on the image
  let ocrText = "";
  try {
    ocrText = await readPicture(dataUrl);
  } catch (err) {
    console.error("Image OCR failed", err);
  }

  // Get compressed visual tag representation
  const compressedDataUrl = await compressImageToDataUrl(file) || dataUrl;

  if (ocrText && ocrText.trim()) {
    return `# OCR Result: ${file.name.replace(/\.[^/.]+$/, "")}

- **File Type**: ${fileType}
- **File Size**: ${sizeKb} KB
- **Timestamp**: ${new Date().toLocaleString()}

---

${ocrText.trim()}

---

### Compressed Visual Representation (For Renderers/Vision Agents)
![Visual Content](${compressedDataUrl})
`;
  }

  return `# Image Asset: ${file.name}

- **Type**: ${fileType}
- **Size**: ${sizeKb} KB
- **Timestamp**: ${new Date().toLocaleString()}

![${file.name}](${compressedDataUrl})
`;
}

/**
 * Master multi-format dispatcher
 */
export async function convertFileToMarkdown(file: File, password?: string): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";

  switch (extension) {
    case "pdf":
      return await convertPdfToMarkdown(file, password);
    case "docx":
    case "doc":
      return await convertDocxToMarkdown(file);
    case "csv":
      return await convertCsvToMarkdown(file);
    case "xlsx":
    case "xls":
      return await convertExcelToMarkdown(file);
    case "json":
      return await convertJsonToMarkdown(file);
    case "xml":
      return await convertXmlToMarkdown(file);
    case "html":
    case "htm":
      return await convertHtmlToMarkdown(file);
    case "png":
    case "jpg":
    case "jpeg":
    case "webp":
    case "gif":
    case "svg":
      return await convertImageToMarkdown(file);
    default:
      return await file.text();
  }
}

/**
 * Sanitizes markdown output: removes triple line breaks, zero-width chars, and trailing spaces
 */
function cleanExtractedMarkdown(md: string): string {
  return md
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+$/gm, "")
    .trim();
}
