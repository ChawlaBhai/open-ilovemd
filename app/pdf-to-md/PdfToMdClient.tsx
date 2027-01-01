"use client";

import React, { useState, useRef, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FileDropzone from "@/components/FileDropzone";
import ProblemNote from "@/components/ProblemNote";
import MarkdownEditor from "@/components/MarkdownEditor";
import CommandMenu from "@/components/CommandMenu";
import { convertPdfToMarkdown, loadPdfReader, PdfPasswordRequiredError, problemText } from "@/lib/converters/toMarkdown";
import { ArrowLeft, Lock, Key, Check } from "lucide-react";
import Link from "next/link";

import AnimatedPixelHeart from "@/components/AnimatedPixelHeart";

export default function PdfToMdClient() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [markdownResult, setMarkdownResult] = useState<string | null>(null);
  const [filename, setFilename] = useState("document.md");
  const [isConverting, setIsConverting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [pdfPassword, setPdfPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const studioRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (markdownResult && studioRef.current) {
      setTimeout(() => {
        studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [markdownResult]);

  // The reader is fetched while the page is open, so the file itself can be converted without internet.
  useEffect(() => {
    loadPdfReader().catch(() => {});
  }, []);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setActiveFile(file);
    setFilename(`${file.name.replace(/\.[^/.]+$/, "")}.md`);
    setPasswordRequired(false);
    setPasswordError(null);
    setPdfPassword("");
    await executeConversion(file);
  };

  const executeConversion = async (file: File, pass?: string) => {
    setIsConverting(true);
    setProblem(null);
    setMarkdownResult(null);
    try {
      const res = await convertPdfToMarkdown(file, pass);
      setMarkdownResult(res);
      setPasswordRequired(false);
      setPasswordError(null);
    } catch (e: any) {
      if (e instanceof PdfPasswordRequiredError || e?.name === "PdfPasswordRequiredError") {
        setPasswordRequired(true);
        if (pass) {
          setPasswordError("Incorrect password. Please try again.");
        }
      } else {
        setPasswordRequired(false);
        setProblem(problemText(e, `"${file.name}"`));
      }
    } finally {
      setIsConverting(false);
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
            <span className="font-bold text-black dark:text-white">— TOOL #01: PDF CONVERTER</span>
            <span className="border border-black dark:border-zinc-600 px-2 py-0.5 text-black dark:text-white font-bold">IN YOUR BROWSER</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              Convert PDF to <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">Markdown.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              Extract document structure, headings, page boundaries, and paragraphs from PDF files into clean Markdown formatted for LLMs, RAG pipelines, and vector database ingestion.
            </p>
          </div>

          {/* 3 Step Workflow */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-black border-t border-black dark:border-zinc-600 pt-4 text-xs font-mono">
            <div className="py-2 sm:pr-4 space-y-1">
              <span className="text-zinc-400 font-bold">STEP 01</span>
              <div className="font-bold text-black dark:text-white">Upload PDF File</div>
              <div className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">Drag & drop your file.</div>
            </div>
            <div className="py-2 sm:px-4 space-y-1">
              <span className="text-zinc-400 font-bold">STEP 02</span>
              <div className="font-bold text-black dark:text-white">Read in Your Browser</div>
              <div className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">Extracted directly inside your browser memory.</div>
            </div>
            <div className="py-2 sm:pl-4 space-y-1">
              <span className="text-zinc-400 font-bold">STEP 03</span>
              <div className="font-bold text-black dark:text-white">RAG Tune & Export</div>
              <div className="text-zinc-600 dark:text-zinc-400 text-[11px] font-sans">See the token estimate and copy the Markdown.</div>
            </div>
          </div>
        </div>

        {/* Workspace */}
        <div className="space-y-6">
          <FileDropzone
            onFilesSelected={handleFiles}
            acceptFormats=".pdf"
            isMultiple={false}
            title="Upload PDF Document"
            subtitle="Drag & drop your .pdf file here. It is read in your browser."
          />

          {/* Password Protection Modal / Form */}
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

          <ProblemNote text={isConverting ? null : problem} />

          {isConverting && (
            <div className="p-8 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 text-center font-mono text-xs">
              <AnimatedPixelHeart size="lg" label="Extracting PDF text layers & building Markdown headings..." />
            </div>
          )}

          {markdownResult && !isConverting && (
            <div ref={studioRef} className="space-y-4 pt-4 scroll-mt-6">
              <div className="flex items-center justify-between font-mono text-xs border-b border-black dark:border-zinc-600 pb-2">
                <span className="font-bold text-emerald-700 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>PDF Successfully Converted ({filename})</span>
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
