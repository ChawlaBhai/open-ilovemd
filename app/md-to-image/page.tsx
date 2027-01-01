"use client";

import React, { useState, useRef, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommandMenu from "@/components/CommandMenu";
import Logo from "@/components/Logo";
import { markdownToSafeHtml } from "@/lib/cleanHtml";
import { toPng } from "html-to-image";
import { ArrowLeft, Download, Upload } from "lucide-react";
import Link from "next/link";

const DEFAULT_MD = `# Count the words

\`\`\`python
text = open("notes.md").read()
print(len(text.split()), "words")
\`\`\`

- **Input**: any Markdown file
- **Output**: one number
`;

export default function MdToImagePage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [markdown, setMarkdown] = useState(DEFAULT_MD);
  const [theme, setTheme] = useState<"brutalist" | "dark">("dark");
  const [cardHtml, setCardHtml] = useState("");
  useEffect(() => setCardHtml(markdownToSafeHtml(markdown)), [markdown]);
  const cardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const text = await file.text();
      setMarkdown(text);
    }
  };

  const handleExportPng = async () => {
    if (!cardRef.current) return;
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true });
      const link = document.createElement("a");
      link.download = "markdown_card.png";
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error("Failed to render PNG card", e);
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
            <span className="font-bold text-black dark:text-white">— TOOL #09: CARD IMAGE RENDERER</span>
            <span className="border border-black dark:border-zinc-600 px-2 py-0.5 text-black dark:text-white font-bold">PNG EXPORTER</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              Render Markdown to <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">PNG Snippet Card.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              Render formatted Markdown code blocks into styled high-resolution PNG image cards for documentation, Twitter/X posts, and README banners.
            </p>
          </div>
        </div>

        {/* Control Bar: Theme Switch & Upload Button */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#121215] p-4 border border-black dark:border-zinc-600 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold uppercase text-black dark:text-white">Card Theme:</span>
              <button
                onClick={() => setTheme("dark")}
                className={`px-3 py-1 border border-black dark:border-zinc-600 font-bold transition-colors ${
                  theme === "dark" ? "bg-black text-white" : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                Obsidian Dark
              </button>
              <button
                onClick={() => setTheme("brutalist")}
                className={`px-3 py-1 border border-black dark:border-zinc-600 font-bold transition-colors ${
                  theme === "brutalist" ? "bg-black text-white" : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                Light Editorial
              </button>
            </div>

            {/* Upload File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".md,.markdown,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1 bg-zinc-100 dark:bg-zinc-900 text-black dark:text-white border border-black dark:border-zinc-600 hover:bg-black hover:text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload .MD File</span>
            </button>
          </div>

          <button
            onClick={handleExportPng}
            className="px-6 py-2.5 bg-black text-white font-mono text-xs font-bold uppercase border border-black dark:border-zinc-600 hover:bg-zinc-800 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG Card</span>
          </button>
        </div>

        {/* Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Left: Input Textarea */}
          <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-4 space-y-2">
            <div className="font-mono text-xs font-bold uppercase border-b border-black dark:border-zinc-600 pb-2 text-black dark:text-white flex justify-between items-center">
              <span>Edit Markdown Code</span>
              <span className="text-[11px] text-zinc-500 font-normal">Supports markdown syntax</span>
            </div>
            <textarea
              aria-label="Markdown text"
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              placeholder="Paste or write Markdown text here..."
              className="w-full h-[450px] p-4 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 text-black dark:text-white resize-none focus:outline-none leading-relaxed"
            />
          </div>

          {/* Right: Rendered Card Image Output */}
          <div className="space-y-2">
            <div className="font-mono text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
              <span>Live Image Output Preview</span>
              <span className="text-emerald-700 font-bold">Ready to Export</span>
            </div>

            {/* Render Container for Image Export */}
            <div
              ref={cardRef}
              className={`p-8 border-2 border-black dark:border-zinc-600 rounded-none shadow-md ${
                theme === "dark"
                  ? "bg-[#09090b] text-[#f4f4f5]"
                  : "bg-white dark:bg-[#121215] text-[#09090b] dark:text-[#f4f4f5]"
              }`}
            >
              {/* Card Top Brand Header */}
              <div className={`flex items-center justify-between border-b pb-4 mb-6 ${
                theme === "dark" ? "border-zinc-800" : "border-black dark:border-zinc-600"
              }`}>
                <div className="flex items-center gap-2">
                  <Logo size="sm" />
                </div>
                <div className={`font-mono text-[11px] uppercase tracking-wider ${
                  theme === "dark" ? "text-zinc-400" : "text-zinc-500"
                }`}>
                  DOCUMENTATION CARD
                </div>
              </div>

              {/* Formatted Markdown Output with Explicit Contrast Styles */}
              <div
                dangerouslySetInnerHTML={{ __html: cardHtml }}
                className={`[contain:paint] ${theme === "dark" ? "card-rendered-dark" : "card-rendered-light"}`}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Embedded CSS for Obsidian Dark & Light Card Contrast */}
      <style jsx global>{`
        /* Obsidian Dark Theme High-Contrast Overrides */
        .card-rendered-dark {
          color: #f4f4f5 !important;
          font-family: system-ui, -apple-system, sans-serif;
          line-height: 1.6;
        }
        .card-rendered-dark h1 {
          color: #ffffff !important;
          font-size: 1.5rem;
          font-weight: 800;
          border-bottom: 2px solid #3f3f46;
          padding-bottom: 0.5rem;
          margin-top: 1rem;
          margin-bottom: 0.75rem;
          font-family: var(--font-mono), monospace;
        }
        .card-rendered-dark h2 {
          color: #ffffff !important;
          font-size: 1.25rem;
          font-weight: 700;
          border-bottom: 1px solid #27272a;
          padding-bottom: 0.25rem;
          margin-top: 1rem;
          margin-bottom: 0.5rem;
          font-family: var(--font-mono), monospace;
        }
        .card-rendered-dark h3 {
          color: #ffffff !important;
          font-size: 1.1rem;
          font-weight: 700;
          margin-top: 0.75rem;
          margin-bottom: 0.5rem;
          font-family: var(--font-mono), monospace;
        }
        .card-rendered-dark p {
          color: #e4e4e7 !important;
          margin-bottom: 0.75rem;
        }
        .card-rendered-dark ul {
          color: #e4e4e7 !important;
          list-style-type: disc;
          padding-left: 1.25rem;
          margin-bottom: 0.75rem;
        }
        .card-rendered-dark ol {
          color: #e4e4e7 !important;
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin-bottom: 0.75rem;
        }
        .card-rendered-dark table, .card-rendered-light table { width: 100%; border-collapse: collapse; margin: 0.75rem 0; font-size: 0.85rem; }
        .card-rendered-dark th, .card-rendered-dark td { border: 1px solid #3f3f46; padding: 0.4rem 0.6rem; text-align: left; }
        .card-rendered-light th, .card-rendered-light td { border: 1px solid #a1a1aa; padding: 0.4rem 0.6rem; text-align: left; }
        .card-rendered-light p { margin-bottom: 0.75rem; }
        .card-rendered-light h3 { font-size: 1.1rem; font-weight: 700; margin: 0.75rem 0 0.5rem; }
        .card-rendered-light ul { list-style-type: disc; padding-left: 1.25rem; margin-bottom: 0.75rem; }
        .card-rendered-light ol { list-style-type: decimal; padding-left: 1.5rem; margin-bottom: 0.75rem; }
        .card-rendered-light blockquote { border-left: 4px solid #09090b; padding: 0.5rem 1rem; background: #f4f4f5; font-style: italic; margin: 0.75rem 0; }
        .card-rendered-dark li {
          color: #e4e4e7 !important;
          margin-bottom: 0.25rem;
        }
        .card-rendered-dark strong {
          color: #ffffff !important;
          font-weight: 700;
        }
        .card-rendered-dark pre {
          background-color: #18181b !important;
          color: #34d399 !important;
          padding: 1rem;
          border: 1px solid #27272a;
          font-family: var(--font-mono), monospace;
          font-size: 0.85rem;
          overflow-x: auto;
          margin: 1rem 0;
        }
        .card-rendered-dark code {
          background-color: #27272a !important;
          color: #34d399 !important;
          padding: 0.15rem 0.35rem;
          font-family: var(--font-mono), monospace;
          font-size: 0.85em;
          border: 1px solid #3f3f46;
        }
        .card-rendered-dark pre code {
          background-color: transparent !important;
          color: inherit !important;
          border: none !important;
          padding: 0 !important;
        }
        .card-rendered-dark blockquote {
          border-left: 4px solid #ffffff;
          padding-left: 1rem;
          color: #a1a1aa !important;
          font-style: italic;
          background: #18181b;
          padding-top: 0.5rem;
          padding-bottom: 0.5rem;
          margin: 0.75rem 0;
        }

        /* Light Editorial Theme Contrast Overrides */
        .card-rendered-light {
          color: #09090b !important;
          font-family: system-ui, -apple-system, sans-serif;
          line-height: 1.6;
        }
        .card-rendered-light h1 {
          color: #09090b !important;
          font-size: 1.5rem;
          font-weight: 800;
          border-bottom: 2px solid #000000;
          padding-bottom: 0.5rem;
          margin-top: 1rem;
          margin-bottom: 0.75rem;
          font-family: var(--font-mono), monospace;
        }
        .card-rendered-light h2 {
          color: #09090b !important;
          font-size: 1.25rem;
          font-weight: 700;
          border-bottom: 1px solid #e4e4e7;
          padding-bottom: 0.25rem;
          margin-top: 1rem;
          margin-bottom: 0.5rem;
          font-family: var(--font-mono), monospace;
        }
        .card-rendered-light p, .card-rendered-light ul, .card-rendered-light li {
          color: #18181b !important;
        }
        .card-rendered-light strong {
          color: #09090b !important;
          font-weight: 700;
        }
        .card-rendered-light pre {
          background-color: #09090b !important;
          color: #f4f4f5 !important;
          padding: 1rem;
          border: 1px solid #000000;
          font-family: var(--font-mono), monospace;
          font-size: 0.85rem;
          overflow-x: auto;
          margin: 1rem 0;
        }
        .card-rendered-light code {
          background-color: #f4f4f5 !important;
          color: #09090b !important;
          padding: 0.15rem 0.35rem;
          font-family: var(--font-mono), monospace;
          font-size: 0.85em;
          border: 1px solid #d4d4d8;
        }
        .card-rendered-light pre code {
          background-color: transparent !important;
          color: inherit !important;
          border: none !important;
          padding: 0 !important;
        }
      `}</style>

      <Footer />
    </div>
  );
}
