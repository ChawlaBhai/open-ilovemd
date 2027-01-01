"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FileDropzone from "@/components/FileDropzone";
import CommandMenu from "@/components/CommandMenu";
import { convertFileToMarkdown, PdfPasswordRequiredError, problemText } from "@/lib/converters/toMarkdown";
import { mdNames } from "@/lib/files";
import JSZip from "jszip";
import { ArrowLeft, Download, CheckCircle, FileCode } from "lucide-react";
import Link from "next/link";

interface BatchItem {
  file: File;
  status: "pending" | "converting" | "done" | "error";
  markdownResult?: string;
  error?: string;
}

export default function BatchPage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const handleFilesSelected = (files: File[]) => {
    const items: BatchItem[] = files.map((f) => ({
      file: f,
      status: "pending",
    }));
    setBatchItems(items);
  };

  const handleStartBatch = async () => {
    if (batchItems.length === 0) return;
    setIsProcessing(true);

    const updated = [...batchItems];

    for (let i = 0; i < updated.length; i++) {
      updated[i].status = "converting";
      setBatchItems([...updated]);

      try {
        const mdText = await convertFileToMarkdown(updated[i].file);
        updated[i].status = "done";
        updated[i].markdownResult = mdText;
      } catch (err) {
        updated[i].status = "error";
        updated[i].error = err instanceof PdfPasswordRequiredError ? "Locked with a password. Convert it alone on the PDF page." : problemText(err, "This file");
      }

      setBatchItems([...updated]);
    }

    setIsProcessing(false);
  };

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("ilovemd_converted_files");

      const ready = batchItems.filter((item) => item.status === "done");
      const names = mdNames(ready.map((item) => item.file.name));
      ready.forEach((item, i) => folder?.file(names[i], item.markdownResult ?? ""));

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ilovemd_batch_converted.zip";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      console.error("ZIP creation failed", e);
    } finally {
      setIsZipping(false);
    }
  };

  const completedCount = batchItems.filter((i) => i.status === "done").length;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f9] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5]">
      <Navbar onOpenCommandMenu={() => setCommandMenuOpen(true)} />
      <CommandMenu isOpen={commandMenuOpen} onClose={() => setCommandMenuOpen(false)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <Link
          href="/#tools-grid"
          className="inline-flex items-center gap-2 font-mono text-xs font-bold text-black dark:text-white hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>

        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-8 space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">— TOOL #11: BATCH SUITE</span>
            <span className="border border-black dark:border-zinc-600 px-2 py-0.5 text-black dark:text-white font-bold">IN YOUR BROWSER</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              Batch Conversion <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">ZIP Suite.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              Upload multiple files at once (mixed PDF, DOCX, XLSX, CSV, JSON, HTML) and convert all of them into a single downloadable .ZIP archive.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <FileDropzone
            onFilesSelected={handleFilesSelected}
            isMultiple={true}
            title="Drag & Drop Multiple Files to Convert"
            subtitle="Upload up to 15 files at once for batch processing. Read in your browser."
          />

          {batchItems.length > 0 && (
            <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 space-y-4 font-mono text-xs text-black dark:text-white">
              <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-3 font-bold uppercase">
                <span>Batch Processing Queue ({batchItems.length} files)</span>
                <span>{completedCount} / {batchItems.length} Done</span>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {batchItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-1 p-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <FileCode className="w-4 h-4 text-black dark:text-white shrink-0" />
                      <span className="font-bold truncate text-black dark:text-white">{item.file.name}</span>
                    </div>

                    <div className="shrink-0">
                      {item.status === "pending" && <span className="text-zinc-500 font-bold">Pending</span>}
                      {item.status === "converting" && <span className="text-amber-600 font-bold animate-pulse">Converting...</span>}
                      {item.status === "done" && (
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle className="w-4 h-4" /> Ready (.md)
                        </span>
                      )}
                      {item.status === "error" && <span className="text-red-600 font-bold">Failed</span>}
                    </div>
                    {item.error && <p className="w-full font-sans text-red-700 dark:text-red-300">{item.error}</p>}
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-black dark:border-zinc-600">
                <button
                  onClick={handleStartBatch}
                  disabled={isProcessing || completedCount === batchItems.length}
                  className="px-6 py-3 bg-black text-white font-bold uppercase border border-black dark:border-zinc-600 disabled:opacity-50 hover:bg-zinc-800 transition-colors"
                >
                  {isProcessing ? "Converting Batch..." : "Start Batch Conversion"}
                </button>

                {completedCount > 0 && (
                  <button
                    onClick={handleDownloadZip}
                    disabled={isZipping}
                    className="px-6 py-3 bg-emerald-700 text-white font-bold uppercase border border-emerald-800 hover:bg-emerald-800 flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isZipping ? "Creating ZIP..." : "Download Batch .ZIP Archive"}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
