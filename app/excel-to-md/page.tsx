"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FileDropzone from "@/components/FileDropzone";
import ProblemNote from "@/components/ProblemNote";
import MarkdownEditor from "@/components/MarkdownEditor";
import CommandMenu from "@/components/CommandMenu";
import { convertExcelToMarkdown, convertCsvToMarkdown, problemText } from "@/lib/converters/toMarkdown";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ExcelToMdPage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [markdownResult, setMarkdownResult] = useState<string | null>(null);
  const [filename, setFilename] = useState("spreadsheet.md");
  const [isConverting, setIsConverting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setIsConverting(true);
    setProblem(null);
    setMarkdownResult(null);
    try {
      const file = files[0];
      setFilename(`${file.name.replace(/\.[^/.]+$/, "")}.md`);
      const ext = file.name.split(".").pop()?.toLowerCase();
      
      let res = "";
      if (ext === "csv") {
        res = await convertCsvToMarkdown(file);
      } else {
        res = await convertExcelToMarkdown(file);
      }
      
      setMarkdownResult(res);
    } catch (e) {
      setProblem(problemText(e, "This file"));
    } finally {
      setIsConverting(false);
    }
  };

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

        {/* Editorial Header Block */}
        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-8 space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">— TOOL #03: SPREADSHEET CONVERTER</span>
            <span className="border border-black dark:border-zinc-600 px-2 py-0.5 text-black dark:text-white font-bold">IN YOUR BROWSER</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              Convert Excel / CSV to <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">Markdown Tables.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              Parse Excel sheets (.xlsx, .xls) and CSV datasets into Markdown tables. Ideal for plugging raw spreadsheet data into a prompt or a search index.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-black border-t border-black dark:border-zinc-600 pt-4 text-xs font-mono">
            <div className="py-2 sm:pr-4 space-y-1">
              <span className="text-zinc-400 font-bold">STEP 01</span>
              <div className="font-bold text-black dark:text-white">Upload XLSX or CSV</div>
              <div className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">Drag & drop your dataset file.</div>
            </div>
            <div className="py-2 sm:px-4 space-y-1">
              <span className="text-zinc-400 font-bold">STEP 02</span>
              <div className="font-bold text-black dark:text-white">Table Formatting</div>
              <div className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">Aligns columns and sanitizes special characters.</div>
            </div>
            <div className="py-2 sm:pl-4 space-y-1">
              <span className="text-zinc-400 font-bold">STEP 03</span>
              <div className="font-bold text-black dark:text-white">Copy Markdown Table</div>
              <div className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">Instant Markdown output ready for prompts.</div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <FileDropzone
            onFilesSelected={handleFiles}
            acceptFormats=".xlsx,.xls,.csv"
            isMultiple={false}
            title="Upload Spreadsheet or CSV File"
            subtitle="Drag & drop your .xlsx or .csv file here. It is read in your browser."
          />

          <ProblemNote text={isConverting ? null : problem} />

          {isConverting && (
            <div className="p-8 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 text-center font-mono text-xs space-y-2">
              <div className="animate-spin w-5 h-5 border-2 border-black dark:border-zinc-600 border-t-transparent mx-auto" />
              <div className="font-bold text-black dark:text-white">Building Markdown tables from spreadsheet rows...</div>
            </div>
          )}

          {markdownResult && !isConverting && (
            <div className="space-y-4">
              <div className="flex items-center justify-between font-mono text-xs border-b border-black dark:border-zinc-600 pb-2">
                <span className="font-bold text-emerald-700">
                  ✓ Spreadsheet Converted to Markdown ({filename})
                </span>
              </div>
              <MarkdownEditor initialValue={markdownResult} filename={filename} />
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
