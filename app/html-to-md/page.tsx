"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FileDropzone from "@/components/FileDropzone";
import ProblemNote from "@/components/ProblemNote";
import MarkdownEditor from "@/components/MarkdownEditor";
import CommandMenu from "@/components/CommandMenu";
import { convertHtmlToMarkdown, problemText } from "@/lib/converters/toMarkdown";
import { ArrowLeft, Code } from "lucide-react";
import Link from "next/link";

export default function HtmlToMdPage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [markdownResult, setMarkdownResult] = useState<string | null>(null);
  const [rawHtmlInput, setRawHtmlInput] = useState("");
  const [filename, setFilename] = useState("webpage.md");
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
      const res = await convertHtmlToMarkdown(file);
      setMarkdownResult(res);
    } catch (e) {
      setProblem(problemText(e, "This file"));
    } finally {
      setIsConverting(false);
    }
  };

  const handleConvertRawHtml = async () => {
    if (!rawHtmlInput.trim()) return;
    setIsConverting(true);
    setProblem(null);
    setMarkdownResult(null);
    try {
      const res = await convertHtmlToMarkdown(rawHtmlInput);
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

        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-8 space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">— TOOL #06: WEBPAGE DOM CLEANER</span>
            <span className="border border-black dark:border-zinc-600 px-2 py-0.5 text-black dark:text-white font-bold">IN YOUR BROWSER</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              Convert HTML Webpage to <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">Markdown.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              Strip JavaScript, ads, styles, and non-semantic DOM elements from raw HTML files or web markup into clean Markdown headers, lists, blockquotes, and text.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <FileDropzone
            onFilesSelected={handleFiles}
            acceptFormats=".html,.htm"
            isMultiple={false}
            title="Upload HTML File"
            subtitle="Drag & drop your .html file here, or paste raw HTML code below."
          />

          <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 space-y-3 font-mono">
            <div className="text-xs font-bold uppercase text-black dark:text-white flex items-center justify-between">
              <span>Or Paste Raw HTML Code</span>
              <Code className="w-4 h-4" />
            </div>
            <textarea
              aria-label="Raw HTML code"
              value={rawHtmlInput}
              onChange={(e) => setRawHtmlInput(e.target.value)}
              placeholder="<h1>Example Web Page</h1><p>Paste raw HTML tags here to convert to Markdown instantly...</p>"
              className="w-full h-36 p-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 text-black dark:text-white resize-none focus:outline-none"
            />
            <button
              onClick={handleConvertRawHtml}
              disabled={!rawHtmlInput.trim() || isConverting}
              className="px-6 py-2.5 bg-black text-white font-mono text-xs font-bold uppercase border border-black dark:border-zinc-600 disabled:opacity-50 hover:bg-zinc-800 transition-colors"
            >
              Convert Raw HTML to Markdown
            </button>
          </div>

          <ProblemNote text={isConverting ? null : problem} />

          {isConverting && (
            <div className="p-8 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 text-center font-mono text-xs space-y-2">
              <div className="animate-spin w-5 h-5 border-2 border-black dark:border-zinc-600 border-t-transparent mx-auto" />
              <div className="font-bold text-black dark:text-white">Stripping HTML clutter and converting DOM tags to Markdown...</div>
            </div>
          )}

          {markdownResult && !isConverting && (
            <div className="space-y-4">
              <div className="flex items-center justify-between font-mono text-xs border-b border-black dark:border-zinc-600 pb-2">
                <span className="font-bold text-emerald-700">
                  ✓ HTML Converted ({filename})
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
