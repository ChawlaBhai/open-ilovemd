"use client";

import React, { useState, useRef, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FileDropzone from "@/components/FileDropzone";
import ProblemNote from "@/components/ProblemNote";
import ToolCard from "@/components/ToolCard";
import MarkdownEditor from "@/components/MarkdownEditor";
import CommandMenu from "@/components/CommandMenu";
import { convertFileToMarkdown, PdfPasswordRequiredError, problemText } from "@/lib/converters/toMarkdown";
import { ArrowUpRight, Sparkles, ShieldCheck, Zap, Layers, Lock, Key, Check } from "lucide-react";

import AnimatedPixelHeart from "@/components/AnimatedPixelHeart";

export default function HomePage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<"ALL" | "TO_MD" | "FROM_MD" | "AI_SUITE">("ALL");
  const [convertedMarkdown, setConvertedMarkdown] = useState<string | null>(null);
  const [activeFilename, setActiveFilename] = useState("converted_document.md");
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [pdfPassword, setPdfPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const studioRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (convertedMarkdown && studioRef.current) {
      setTimeout(() => {
        studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [convertedMarkdown]);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setActiveFile(file);
    setActiveFilename(`${file.name.replace(/\.[^/.]+$/, "")}.md`);
    setPasswordRequired(false);
    setPasswordError(null);
    setPdfPassword("");
    await executeConversion(file);
  };

  const executeConversion = async (file: File, pass?: string) => {
    setIsProcessing(true);
    setProblem(null);
    setConvertedMarkdown(null);
    try {
      const mdResult = await convertFileToMarkdown(file, pass);
      setConvertedMarkdown(mdResult);
      setPasswordRequired(false);
      setPasswordError(null);
    } catch (err: any) {
      if (err instanceof PdfPasswordRequiredError || err?.name === "PdfPasswordRequiredError" || err?.name === "PasswordException") {
        setPasswordRequired(true);
        if (pass) {
          setPasswordError("Incorrect password. Please try again.");
        }
      } else {
        setPasswordRequired(false);
        setProblem(problemText(err, `"${file.name}"`));
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeFile && pdfPassword) {
      executeConversion(activeFile, pdfPassword);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f9] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5]">
      <Navbar onOpenCommandMenu={() => setCommandMenuOpen(true)} />
      <CommandMenu isOpen={commandMenuOpen} onClose={() => setCommandMenuOpen(false)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 md:space-y-16">
        
        {/* Editorial Section Header 01 */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">— 01 WHY MARKDOWN FOR AI</span>
            <a href="#quick-converter" className="hover:underline flex items-center gap-1 font-bold text-black dark:text-white">
              <span>QUICK CONVERT</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Hero Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-2">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold font-mono tracking-tight leading-[1.05] text-black dark:text-white">
                Convert & tune any document for <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-8">LLMs & RAG.</span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 font-sans max-w-xl leading-relaxed">
                Turn PDF, Word, Excel, web pages and more into clean Markdown, hide the private parts, and copy it into the model you use. Your files are read in this browser.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 font-mono text-xs">
                <a
                  href="#quick-converter"
                  className="w-full sm:w-auto px-6 py-3 bg-black text-white font-bold uppercase border border-black dark:border-zinc-600 hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2"
                >
                  <span>Choose a file</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <a
                  href="/online-md-editor"
                  className="w-full sm:w-auto px-6 py-3 bg-amber-50 dark:bg-transparent text-black dark:text-white font-bold uppercase border border-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors flex items-center justify-center gap-2"
                >
                  <span>Online MD & RAG Studio</span>
                  <Sparkles className="w-4 h-4 text-amber-600" />
                </a>
              </div>
            </div>

            {/* Right Feature Panel */}
            <div className="lg:col-span-5 border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 space-y-4 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-3">
                <span className="font-bold text-black dark:text-white uppercase">HOW IT WORKS</span>
                <span className="bg-black text-white text-[10px] px-1.5 py-0.5 font-bold">NO UPLOAD</span>
              </div>

              <div className="space-y-3 text-zinc-700 dark:text-zinc-300 font-sans text-xs">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-mono text-black dark:text-white uppercase text-xs block">Your files stay here</strong>
                    PDF, DOCX, XLSX and JSON files are read inside your browser. Open the network tab and see.
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-mono text-black dark:text-white uppercase text-xs block">Clean structure</strong>
                    Real headings and tables instead of a wall of text, and a token estimate next to it.
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Layers className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-mono text-black dark:text-white uppercase text-xs block">No limits from us</strong>
                    No account and no daily count. The memory of your device is the limit.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Feature Columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black dark:divide-zinc-600 border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] font-mono text-xs">
            <div className="p-5 space-y-2">
              <div className="text-zinc-400 font-bold">01</div>
              <h3 className="font-bold text-sm text-black dark:text-white">Multi-Format Input</h3>
              <p className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">
                Convert PDF, DOCX, XLSX, CSV, JSON, XML, HTML, and Images into Markdown.
              </p>
              <a href="#tools-grid" className="inline-flex items-center gap-1 font-bold pt-1 text-black dark:text-white hover:underline">
                <span>View Tools</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="p-5 space-y-2">
              <div className="text-zinc-400 font-bold">02</div>
              <h3 className="font-bold text-sm text-black dark:text-white">Online MD & RAG Studio</h3>
              <p className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">
                Create, edit, multi-tab, and auto-save Markdown & TXT files with live token calculations.
              </p>
              <a href="/online-md-editor" className="inline-flex items-center gap-1 font-bold pt-1 text-black dark:text-white hover:underline">
                <span>Open Studio</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="p-5 space-y-2">
              <div className="text-zinc-400 font-bold">03</div>
              <h3 className="font-bold text-sm text-black dark:text-white">RAG Token Calculator</h3>
              <p className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">
                A token estimate from the length of the text, while you type.
              </p>
              <a href="/online-md-editor" className="inline-flex items-center gap-1 font-bold pt-1 text-black dark:text-white hover:underline">
                <span>RAG Studio</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="p-5 space-y-2">
              <div className="text-zinc-400 font-bold">04</div>
              <h3 className="font-bold text-sm text-black dark:text-white">Reverse Exporter</h3>
              <p className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">
                Export Markdown back into vector PDF, Word DOCX, and PNG social card images.
              </p>
              <a href="/md-to-pdf" className="inline-flex items-center gap-1 font-bold pt-1 text-black dark:text-white hover:underline">
                <span>PDF Exporter</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* Section 02: Quick Drag & Drop Converter */}
        <section id="quick-converter" className="scroll-mt-24 space-y-4 pt-4">
          <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">— 02 INSTANT CONVERSION WORKSPACE</span>
            <span>READ IN YOUR BROWSER</span>
          </div>

          <FileDropzone onFilesSelected={handleFilesSelected} />

          {/* Password Protection Modal / Prompt */}
          {passwordRequired && (
            <div className="border-2 border-black dark:border-zinc-600 bg-amber-50 dark:bg-transparent p-6 space-y-3 font-mono text-xs shadow-[4px_4px_0px_#000000] animate-fade-in">
              <div className="flex items-center gap-2 text-black dark:text-white font-bold uppercase text-sm">
                <Lock className="w-5 h-5 text-red-600" />
                <span>🔒 PDF is Password Protected</span>
              </div>
              <p className="font-sans text-zinc-700 dark:text-zinc-300 text-xs">
                This document is encrypted. Enter the password below to decrypt and extract its contents in-browser:
              </p>
              <form onSubmit={handlePasswordSubmit} className="flex flex-wrap gap-2 pt-1">
                <input
                  aria-label="PDF password"
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  placeholder="Enter PDF Password..."
                  className="p-2 border border-black dark:border-zinc-600 text-xs font-mono bg-white dark:bg-[#121215] flex-1 min-w-[200px] focus:outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-5 py-2 bg-black text-white font-bold uppercase border border-black dark:border-zinc-600 hover:bg-zinc-800 transition-colors flex items-center gap-1.5 shadow-[2px_2px_0px_#000]"
                >
                  <Key className="w-4 h-4" />
                  <span>Decrypt & Convert</span>
                </button>
              </form>
              {passwordError && (
                <div className="text-red-600 font-bold text-xs pt-1">{passwordError}</div>
              )}
            </div>
          )}

          <ProblemNote text={isProcessing ? null : problem} />

          {isProcessing && (
            <div className="p-8 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 text-center font-mono text-xs">
              <AnimatedPixelHeart size="lg" label="Parsing document & rendering Markdown syntax..." />
            </div>
          )}

          {convertedMarkdown && !isProcessing && (
            <div ref={studioRef} className="space-y-4 pt-4 scroll-mt-6">
              <div className="flex items-center justify-between font-mono text-xs border-b border-black dark:border-zinc-600 pb-2">
                <span className="font-bold text-emerald-700 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Conversion Complete ({activeFilename})</span>
                </span>
                <button
                  onClick={() => setConvertedMarkdown(null)}
                  className="hover:underline font-semibold text-zinc-500"
                >
                  Clear Output
                </button>
              </div>

              <MarkdownEditor initialValue={convertedMarkdown} filename={activeFilename} />
            </div>
          )}
        </section>

        {/* Section 03: Categorized Tools Grid */}
        <section id="tools-grid" className="scroll-mt-24 space-y-6 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black dark:border-zinc-600 pb-3 font-mono text-xs">
            <div>
              <span className="font-bold text-black dark:text-white uppercase">— 03 ALL CONVERSION TOOLS</span>
              <p className="text-zinc-500 font-sans text-xs mt-0.5">Dedicated tool routes for document processing</p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 flex-wrap">
              <button
                onClick={() => setActiveCategory("ALL")}
                className={`px-3 py-1 border border-black dark:border-zinc-600 font-bold uppercase transition-colors ${
                  activeCategory === "ALL" ? "bg-black text-white" : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                ALL
              </button>
              <button
                onClick={() => setActiveCategory("TO_MD")}
                className={`px-3 py-1 border border-black dark:border-zinc-600 font-bold uppercase transition-colors ${
                  activeCategory === "TO_MD" ? "bg-black text-white" : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                TO MARKDOWN
              </button>
              <button
                onClick={() => setActiveCategory("FROM_MD")}
                className={`px-3 py-1 border border-black dark:border-zinc-600 font-bold uppercase transition-colors ${
                  activeCategory === "FROM_MD" ? "bg-black text-white" : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                FROM MARKDOWN
              </button>
              <button
                onClick={() => setActiveCategory("AI_SUITE")}
                className={`px-3 py-1 border border-black dark:border-zinc-600 font-bold uppercase transition-colors ${
                  activeCategory === "AI_SUITE" ? "bg-black text-white" : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                STUDIO & EXPORTS
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(activeCategory === "ALL" || activeCategory === "TO_MD") && (
              <>
                <ToolCard
                  index="01"
                  title="PDF to Markdown"
                  description="Extract text headers, paragraphs, and page structures into clean Markdown formatted for vector DB ingestion."
                  href="/pdf-to-md"
                  badgeText="PDF → MD"
                  isPopular
                />
                <ToolCard
                  index="02"
                  title="Word DOCX to Markdown"
                  description="Convert Word documents preserving heading levels, bold/italic typography, bullet points, and tables."
                  href="/docx-to-md"
                  badgeText="DOCX → MD"
                  isPopular
                />
                <ToolCard
                  index="03"
                  title="Excel / CSV to Markdown"
                  description="Turn spreadsheets and CSV raw text into formatted Markdown data tables for LLM prompt context."
                  href="/excel-to-md"
                  badgeText="XLSX / CSV → MD"
                />
                <ToolCard
                  index="04"
                  title="JSON / XML to Markdown"
                  description="Format JSON trees or raw XML markup into readable Markdown code blocks and summary lists."
                  href="/json-to-md"
                  badgeText="JSON / XML → MD"
                />
                <ToolCard
                  index="05"
                  title="Image to Markdown"
                  description="Read the words in a picture (OCR, English) and get them as Markdown."
                  href="/image-to-md"
                  badgeText="IMG → MD"
                />
                <ToolCard
                  index="06"
                  title="YouTube to Markdown"
                  description="Turn a YouTube transcript or subtitle file into tidy Markdown with minute-by-minute timestamps."
                  href="/youtube-to-md"
                  badgeText="YT → MD"
                />
                <ToolCard
                  index="12"
                  title="HTML to Markdown"
                  description="Turn an HTML file or pasted markup into Markdown, without scripts and styles."
                  href="/html-to-md"
                  badgeText="HTML → MD"
                />
                <ToolCard
                  index="14"
                  title="URL to Markdown"
                  description="Get the text of a public web page as Markdown. The server of this site fetches the page."
                  href="/url-to-md"
                  badgeText="URL → MD"
                />
              </>
            )}

            {(activeCategory === "ALL" || activeCategory === "FROM_MD") && (
              <>
                <ToolCard
                  index="07"
                  title="Markdown to PDF"
                  description="Export formatted Markdown documents into vector PDF files with clean editorial styling."
                  href="/md-to-pdf"
                  badgeText="MD → PDF"
                />
                <ToolCard
                  index="08"
                  title="Markdown to Word DOCX"
                  description="Export Markdown headings, code blocks, and tables into Microsoft Word compatible .docx documents."
                  href="/md-to-docx"
                  badgeText="MD → DOCX"
                />
                <ToolCard
                  index="09"
                  title="Markdown to Image Card"
                  description="Render formatted Markdown cards into high-resolution PNG images for documentation & social cards."
                  href="/md-to-image"
                  badgeText="MD → PNG"
                />
              </>
            )}

            {(activeCategory === "ALL" || activeCategory === "AI_SUITE") && (
              <>
                <ToolCard
                  index="10"
                  title="Online MD & RAG Studio"
                  description="Create, edit, multi-tab, and auto-save Markdown & TXT files with live token calculations."
                  href="/online-md-editor"
                  badgeText="STUDIO"
                  isPopular
                />
                <ToolCard
                  index="11"
                  title="Batch Converter Suite"
                  description="Upload multiple mixed format files and convert all of them into a single downloadable .ZIP archive."
                  href="/batch"
                  badgeText="BATCH ZIP"
                />
              </>
            )}
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
