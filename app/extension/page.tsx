"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommandMenu from "@/components/CommandMenu";
import Logo from "@/components/Logo";
import { Download, ArrowLeft, ShieldCheck, Zap, Layers, FileText, TableProperties } from "lucide-react";
import Link from "next/link";
import { version } from "@/extension/manifest.json";

export default function ExtensionPage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [activePreviewTab, setActivePreviewTab] = useState<"web" | "files">("web");

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f9] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5]">
      <Navbar onOpenCommandMenu={() => setCommandMenuOpen(true)} />
      <CommandMenu isOpen={commandMenuOpen} onClose={() => setCommandMenuOpen(false)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 animate-fade-in">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs font-bold text-black dark:text-white hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        {/* Editorial Hero Block */}
        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 sm:p-10 space-y-6 font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black dark:border-zinc-600 pb-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">FOR CHROME, EDGE AND BRAVE</span>
            <span className="bg-black text-white px-2 py-0.5 text-[11px] font-bold">MANIFEST V3</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 space-y-4 flex flex-col justify-center">
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono leading-tight">
                ILoveMD <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">Chrome Extension.</span>
              </h1>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 font-sans leading-relaxed max-w-2xl">
                Turn the page you are reading, a selection or a local file (PDF, DOCX, XLSX) into clean Markdown, from your toolbar.
              </p>

              {/* Download */}
              <div className="flex flex-wrap items-center gap-3 pt-2 font-mono text-xs">
                <a
                  href="/extension/ilovemd-extension.zip"
                  download="ilovemd-extension.zip"
                  className="px-5 py-3.5 bg-black text-white font-bold uppercase border border-black dark:border-zinc-600 hover:bg-zinc-800 transition-colors flex items-center gap-2 cursor-pointer shadow-[2px_2px_0px_#000000]"
                >
                  <Download className="w-4 h-4" />
                  <span>Download the extension</span>
                </a>
              </div>
            </div>

            {/* A drawing of the popup */}
            <div className="lg:col-span-5 border-2 border-black dark:border-zinc-600 bg-zinc-100 dark:bg-zinc-900 p-6 space-y-4 shadow-[4px_4px_0px_#000000] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-2 mb-3">
                  <div className="flex items-center gap-1.5">
                    <Logo size="sm" />
                    <span className="font-mono text-[9px] font-bold text-zinc-500">v{version}</span>
                  </div>
                  <span className="font-mono text-[9px] font-bold uppercase bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 px-2 py-0.5 border border-emerald-300">
                    LOCAL
                  </span>
                </div>

                {/* Tab Toggles */}
                <div className="flex border border-black dark:border-zinc-600 bg-zinc-200 dark:bg-zinc-800 p-0.5 font-mono text-[10px] font-bold mb-3">
                  <button 
                    onClick={() => setActivePreviewTab("web")}
                    className={`flex-1 py-1 text-center transition-colors ${activePreviewTab === "web" ? "bg-white dark:bg-[#121215] text-black dark:text-white border border-black dark:border-zinc-600" : "text-zinc-500 hover:text-black dark:hover:text-white dark:text-zinc-400"}`}
                  >
                    🌐 Webpage Scraper
                  </button>
                  <button 
                    onClick={() => setActivePreviewTab("files")}
                    className={`flex-1 py-1 text-center transition-colors ${activePreviewTab === "files" ? "bg-white dark:bg-[#121215] text-black dark:text-white border border-black dark:border-zinc-600" : "text-zinc-500 hover:text-black dark:hover:text-white dark:text-zinc-400"}`}
                  >
                    📁 Local Converter
                  </button>
                </div>

                {activePreviewTab === "web" ? (
                  <div className="space-y-3 font-mono text-xs">
                    <div className="bg-black text-white p-2 text-center font-bold uppercase text-[10px]">
                      ⚡ Convert Active Page to MD
                    </div>
                    <div className="bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 p-3 space-y-1.5 text-[10px] font-sans">
                      <div className="text-emerald-700 font-mono font-bold">Tokens: about 412</div>
                      <div className="text-black dark:text-white font-bold"># How tea is made</div>
                      <p className="text-zinc-500 line-clamp-3">Fresh leaves are left to wilt, then rolled, and then dried. How long they rest in between decides the kind of tea...</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 font-mono text-xs">
                    <div className="border border-dashed border-zinc-400 bg-white dark:bg-[#121215] p-4 text-center space-y-1.5 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900 dark:bg-zinc-900 transition-colors">
                      <FileText className="w-6 h-6 text-zinc-400 mx-auto" />
                      <div className="font-bold text-[10px] text-zinc-700 dark:text-zinc-300 uppercase">Drag & Drop Documents Here</div>
                      <div className="text-[9px] text-zinc-400 font-sans">Supports PDF, DOCX, XLSX, JSON, CSV</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono border-t border-zinc-200 dark:border-zinc-700 pt-3 mt-4">
                <span className="font-bold text-zinc-500">Shortcut: Option+Shift+M</span>
                <span className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-2 py-1 border border-black dark:border-zinc-600 transition-colors cursor-pointer">
                  Open in Studio
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Keyboard Shortcuts Highlight Banner */}
        <div>
          <div className="border-2 border-black dark:border-zinc-600 bg-orange-50 dark:bg-transparent/50 p-6 space-y-4 font-mono shadow-[3px_3px_0px_#f97316]">
            <div className="flex items-center gap-2 border-b border-orange-200 pb-2">
              <span className="bg-orange-100 dark:bg-orange-900/60 text-orange-800 border border-orange-300 font-bold px-2 py-0.5 text-[10px] rounded uppercase">
                SHORTCUT
              </span>
            </div>
            <h3 className="text-sm font-bold uppercase tracking-tight text-orange-950 dark:text-orange-500">
              Page to Markdown by keyboard
            </h3>
            <p className="font-sans text-zinc-700 dark:text-zinc-300 text-xs leading-relaxed">
              Press these keys on any website to read its main text and open it in Studio:
            </p>
            <div className="flex gap-4 font-mono text-xs font-bold pt-1">
              <div className="bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 px-3 py-1.5 shadow-[2px_2px_0px_#000000]">
                macOS: Option + Shift + M
              </div>
              <div className="bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 px-3 py-1.5 shadow-[2px_2px_0px_#000000]">
                Windows: Alt + Shift + M
              </div>
            </div>
          </div>

        </div>

        {/* 3 Step Installation Guide */}
        <div className="space-y-4 font-mono">
          <div className="border-b border-black dark:border-zinc-600 pb-2 text-xs font-bold text-black dark:text-white uppercase">
            — PUT IT IN BY HAND
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 space-y-3">
              <div className="text-2xl font-bold text-black dark:text-white">01</div>
              <h3 className="font-bold text-sm text-black dark:text-white">Download & Unzip</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
                Click the Download button above to save <code className="bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white dark:bg-zinc-800 px-1 border border-zinc-300 dark:border-zinc-600 text-black dark:text-white">ilovemd-extension.zip</code> and extract its contents into a local folder.
              </p>
            </div>

            <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 space-y-3">
              <div className="text-2xl font-bold text-black dark:text-white">02</div>
              <h3 className="font-bold text-sm text-black dark:text-white">Enable Developer Mode</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
                Open Chrome and navigate to <code className="bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white dark:bg-zinc-800 px-1 border border-zinc-300 dark:border-zinc-600 text-black dark:text-white">chrome://extensions</code>. Toggle on <strong>Developer mode</strong> in the top-right corner.
              </p>
            </div>

            <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 space-y-3">
              <div className="text-2xl font-bold text-black dark:text-white">03</div>
              <h3 className="font-bold text-sm text-black dark:text-white">Load Unpacked Extension</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
                Click <strong>Load unpacked</strong> in top-left and select the extracted extension folder. Pin ILoveMD to your Chrome toolbar!
              </p>
            </div>
          </div>
        </div>

        {/* Key Extension Features */}
        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-8 space-y-6 font-mono">
          <div className="border-b border-black dark:border-zinc-600 pb-3 text-xs font-bold text-black dark:text-white uppercase">
            — WHAT IT DOES
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs font-sans">
            <div className="space-y-2 border border-zinc-200 dark:border-zinc-700 p-4 bg-zinc-50 dark:bg-zinc-900">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h4 className="font-mono font-bold text-black dark:text-white">Stays on your device</h4>
              <p className="text-zinc-600 dark:text-zinc-400 text-xs">
                The text of the page is read in its own tab and converted in the popup. Nothing is uploaded.
              </p>
            </div>

            <div className="space-y-2 border border-zinc-200 dark:border-zinc-700 p-4 bg-zinc-50 dark:bg-zinc-900">
              <Zap className="w-5 h-5 text-amber-500" />
              <h4 className="font-mono font-bold text-black dark:text-white">Token estimate</h4>
              <p className="text-zinc-600 dark:text-zinc-400 text-xs">
                Worked out from the length of the text, right in the popup.
              </p>
            </div>

            <div className="space-y-2 border border-zinc-200 dark:border-zinc-700 p-4 bg-zinc-50 dark:bg-zinc-900">
              <Layers className="w-5 h-5 text-sky-600" />
              <h4 className="font-mono font-bold text-black dark:text-white">Right-Click Context Menu</h4>
              <p className="text-zinc-600 dark:text-zinc-400 text-xs">
                Select any text block on any website, right-click, and convert the selection directly to Markdown.
              </p>
            </div>

            <div className="space-y-2 border border-zinc-200 dark:border-zinc-700 p-4 bg-zinc-50 dark:bg-zinc-900">
              <TableProperties className="w-5 h-5 text-indigo-600" />
              <h4 className="font-mono font-bold text-black dark:text-white">Table Extraction</h4>
              <p className="text-zinc-600 dark:text-zinc-400 text-xs">
                Tables on the page come across as Markdown tables.
              </p>
            </div>
          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
}
