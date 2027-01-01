"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProblemNote from "@/components/ProblemNote";
import MarkdownEditor from "@/components/MarkdownEditor";
import CommandMenu from "@/components/CommandMenu";
import { exportMarkdownToDocx } from "@/lib/converters/fromMarkdown";
import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";

const DEFAULT_MD = `# Executive Summary & Project Proposal

## 1. Objectives
Convert raw Markdown text into Microsoft Word (.docx) compatible format for business distribution and offline reviewing.

## 2. Key Features
- Native Word heading hierarchy preservation
- Markdown tables exported as formatted Word table cells
- Blockquotes and code snippets styled consistently

| Feature | Support Level | Output Format |
| --- | --- | --- |
| Headings | H1 - H6 | Heading Styles |
| Tables | Fully Preserved | Table Grid |
| Bullet Lists | Supported | Word List |
`;

export default function MdToDocxPage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [markdownContent, setMarkdownContent] = useState(DEFAULT_MD);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const handleExport = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await exportMarkdownToDocx(markdownContent, "document.docx");
    } catch (e) {
      setProblem(e instanceof Error && /internet/.test(e.message) ? e.message : "The file couldn't be made. Please try once more.");
    } finally {
      setBusy(false);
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

        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-8 space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">— TOOL #08: WORD EXPORTER</span>
            <span className="border border-black dark:border-zinc-600 px-2 py-0.5 text-black dark:text-white font-bold">IN YOUR BROWSER</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              Export Markdown to <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">Word DOCX.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              Export Markdown documents directly into Microsoft Word (.docx) files preserving headings, tables, and lists.
            </p>
          </div>
        </div>

        <div className="space-y-4 font-mono text-xs">
          <div className="flex justify-end">
            <button
              onClick={handleExport}
              disabled={busy}
              className="px-6 py-3 bg-black text-white font-bold uppercase border border-black dark:border-zinc-600 hover:bg-zinc-800 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>{busy ? "Making your file..." : "Export DOCX Document"}</span>
            </button>
          </div>

          <ProblemNote text={problem} />

          <MarkdownEditor
            initialValue={markdownContent}
            filename="document.docx"
            onContentChange={(val) => setMarkdownContent(val)}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
