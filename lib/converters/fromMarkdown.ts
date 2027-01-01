import { markdownToSafeHtml } from "../cleanHtml";
import * as XLSX from "xlsx";

export async function convertMarkdownToHtml(markdownText: string): Promise<string> {
  const htmlContent = markdownToSafeHtml(markdownText);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ILoveMD Export</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 20px;
      color: #09090b;
      background: #ffffff;
    }
    h1 { border-bottom: 2px solid #000; padding-bottom: 8px; font-size: 24px; font-weight: 800; }
    h2 { border-bottom: 1px solid #e4e4e7; padding-bottom: 4px; margin-top: 24px; font-size: 20px; font-weight: 700; }
    h3 { font-size: 16px; margin-top: 18px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }
    th { background: #000; color: #fff; text-align: left; padding: 8px 12px; font-weight: bold; }
    td { border: 1px solid #e4e4e7; padding: 8px 12px; }
    code { background: #f4f4f5; padding: 2px 6px; border-radius: 2px; font-family: monospace; font-size: 13px; }
    pre { background: #09090b; color: #f4f4f5; padding: 16px; overflow-x: auto; font-family: monospace; }
    blockquote { border-left: 4px solid #000; padding-left: 16px; color: #52525b; font-style: italic; background: #fafafa; padding-top: 4px; padding-bottom: 4px; }
    img { max-width: 100%; height: auto; display: block; margin: 16px 0; border: 1px solid #e4e4e7; }
  </style>
</head>
<body>
  ${htmlContent}
</body>
</html>`;
}

const named = (filename: string, ext: string) => (filename.endsWith(ext) ? filename : `${filename}${ext}`);

export async function exportMarkdownToDocx(markdownText: string, filename: string = "document.docx"): Promise<void> {
  const { markdownToDocxBlob } = await import("./docx");
  downloadBlob(await markdownToDocxBlob(markdownText), named(filename, ".docx"));
}

export async function exportMarkdownToPdf(markdownText: string, filename: string = "document.pdf"): Promise<void> {
  const { markdownToPdfBlob } = await import("./pdf");
  downloadBlob(await markdownToPdfBlob(markdownText), named(filename, ".pdf"));
}

export function exportMarkdownTablesToExcel(markdownText: string, filename: string = "tables.xlsx"): void {
  const tableRegex = /\|(.+)\|[\r\n]+\|[-:\s|]+\|[\r\n]+((?:\|.+\|[\r\n]*)+)/g;
  let match;
  const workbook = XLSX.utils.book_new();
  let tableIndex = 1;

  while ((match = tableRegex.exec(markdownText)) !== null) {
    const headerLine = match[1];
    const bodyLines = match[2].trim().split("\n");

    const headers = headerLine.split("|").map(h => h.trim()).filter(Boolean);
    const rows = bodyLines.map(line =>
      line.split("|").map(cell => cell.trim()).filter(Boolean)
    );

    const sheetData = [headers, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(workbook, worksheet, `Table_${tableIndex++}`);
  }

  if (tableIndex === 1) {
    const lines = markdownText.split("\n").map(l => [l]);
    const worksheet = XLSX.utils.aoa_to_sheet([["Content"], ...lines]);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Markdown_Content");
  }

  XLSX.writeFile(workbook, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Some phones start the download a moment later and need the address until then.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
