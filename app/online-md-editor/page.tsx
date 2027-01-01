"use client";

import React, { useState, useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MarkdownEditor from "@/components/MarkdownEditor";
import ProblemNote from "@/components/ProblemNote";
import CommandMenu from "@/components/CommandMenu";
import { ArrowLeft, Upload, Plus, ExternalLink, X, FileText, Sparkles, Undo2, Check, Download, Loader2 } from "lucide-react";
import Link from "next/link";
import { convertHtmlToMarkdown, problemText } from "@/lib/converters/toMarkdown";
import { useStudioDocs } from "@/lib/useStudioDocs";
import type { StudioDoc } from "@/lib/studioStore";
import { mdNames } from "@/lib/files";
import { downloadBlob } from "@/lib/converters/fromMarkdown";
import { readHandoff, type Handoff } from "@/lib/studioMessages";

const DEFAULT_DOC = `# Online MD & RAG Studio

Welcome to **the Studio**! Edit and clean your Markdown before you hand it to a language model.

## Features Included
- **Multi-Tab Document Workspace**: Work on multiple files simultaneously or spawn new browser windows.
- **Token Estimate**: Worked out from the length of the text while you type.
- **Redact**: Find emails, phone numbers, tax IDs and card numbers, and pick what to hide.

### Sample Data Table
| Parameter | Value | Status |
| --- | --- | --- |
| Storage | In this browser | Active |
| Autosave | While you type | Active |
`;

const SAMPLE = { name: "untitled.md", content: DEFAULT_DOC };

/** A web page the extension read, with its details and outline on top. */
async function pageToMarkdown(page: Extract<Handoff, { kind: "page" }>): Promise<string> {
  const body = (await convertHtmlToMarkdown(page.html)).replace(/\n{3,}/g, "\n\n").trim();
  const outline = page.headings.map((h) => `${"  ".repeat(h.level - 1)}- ${h.text}\n`).join("");
  return `**Title:** ${page.title}\n\n**Author:** ${page.author || "Unknown"}\n\n**Date:** ${page.date || "Unknown"}\n\n**Source:** [${page.url}](${page.url})\n\n---\n\n${
    outline ? `# Page Structure Map\n\`\`\`text\n${outline}\n\`\`\`\n\n---\n\n` : ""
  }${body}`;
}

export default function OnlineMdEditorPage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const { docs: tabs, ready, saveState, add, update, remove, restore, save, unsavedDocs } = useStudioDocs(SAMPLE);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [closed, setClosed] = useState<StudioDoc[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>("");

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const handleRenameTab = (id: string, newName: string) => {
    setEditingTabId(null);
    const name = newName.trim();
    if (name) update(id, { name: name.includes(".") ? name : `${name}.md` });
  };

  // Once the saved documents are here, take in what other pages and the extension send.
  useEffect(() => {
    if (!ready) return;

    // "Open in Studio" on the web page and YouTube tools
    let sent: string | null = null;
    try { sent = localStorage.getItem("transfer_markdown"); } catch {}
    if (sent) {
      const text = sent;
      const name = (/^(?:# |\*\*Title:\*\* )(.+)$/m.exec(text)?.[1] ?? "document").replace(/[^\p{L}\p{M}\p{N} _-]/gu, "").trim().slice(0, 40) || "document";
      setActiveTabId(add(`${name}.md`, text, "first").id);
      // It leaves the hand-over place only after it is stored here.
      void save().then(() => {
        if (!unsavedDocs().some((d) => d.content === text) && localStorage.getItem("transfer_markdown") === text) localStorage.removeItem("transfer_markdown");
      });
    }

    // ?new=true starts a fresh blank tab. A refresh must not open one more.
    if (new URLSearchParams(window.location.search).get("new") === "true") {
      window.history.replaceState(null, "", window.location.pathname);
      setActiveTabId(add("new_document.md", "# New Blank Document\n\nStart writing your Markdown text here...").id);
    }

    const handleMessage = async (event: MessageEvent) => {
      const sent = readHandoff(event, window);
      if (!sent) return;
      if (sent.kind === "page" && sent.type === "youtube") {
        window.location.assign(`/youtube-to-md?url=${encodeURIComponent(sent.url)}`);
        return;
      }
      try {
        const text = sent.kind === "text" ? sent.text : await pageToMarkdown(sent);
        const name = sent.kind === "text" ? "extracted_document.md" : `${(sent.title || "webpage").replace(/[^a-zA-Z0-9_\-]/g, "_")}.md`;
        setActiveTabId(add(name, text, "first").id);
      } catch (err) {
        setProblem(problemText(err, "The page from the extension"));
      }
    };
    window.addEventListener("message", handleMessage);
    // Tells the extension that this page can take its text now.
    window.postMessage({ type: "ILOVEMD_PAGE_READY" }, window.location.origin);
    return () => window.removeEventListener("message", handleMessage);
  }, [ready, add, save, unsavedDocs]);

  const handleNewTab = () => setActiveTabId(add(`document_${tabs.length + 1}.md`, "# New Blank Document\n\nType or paste your Markdown text...").id);

  const handleOpenInNewBrowserTab = () => {
    window.open("/online-md-editor?new=true", "_blank");
  };

  const handleCloseTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length === 1) return;
    if (activeTab?.id === id) setActiveTabId(tabs.find((t) => t.id !== id)!.id);
    const doc = remove(id);
    if (doc) setClosed((c) => [...c, doc]);
  };

  const handleUndoClose = () => {
    const doc = closed[closed.length - 1];
    if (!doc) return;
    restore(doc);
    setActiveTabId(doc.id);
    setClosed(closed.slice(0, -1));
  };

  const handleRescue = async () => {
    const left = unsavedDocs(), list = left.length ? left : activeTab ? [activeTab] : [];
    if (list.length === 1) return downloadBlob(new Blob([list[0].content], { type: "text/markdown;charset=utf-8" }), list[0].name.endsWith(".md") ? list[0].name : `${list[0].name}.md`);
    const zip = new (await import("jszip")).default();
    mdNames(list.map((d) => d.name)).forEach((n, i) => zip.file(n, list[i].content));
    downloadBlob(await zip.generateAsync({ type: "blob" }), "studio-documents.zip");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, pass?: string) => {
    if (e.target.files && e.target.files.length > 0) {
      const input = e.target;
      const file = e.target.files[0];
      setProblem(null);
      try {
        const { convertFileToMarkdown } = await import("@/lib/converters/toMarkdown");
        const text = await convertFileToMarkdown(file, pass);
        setActiveTabId(add(file.name.endsWith(".md") ? file.name : `${file.name.replace(/\.[^/.]+$/, "")}.md`, text).id);
      } catch (err: any) {
        if (err?.name === "PdfPasswordRequiredError" || err?.name === "PasswordException" ) {
          const userPass = prompt(`🔒 "${file.name}" is password protected.\n\nEnter password to decrypt:`);
          if (userPass) {
            await handleFileUpload(e, userPass);
            return;
          }
        } else {
          setProblem(problemText(err, `"${file.name}"`));
        }
      } finally {
        input.value = "";
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f9] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5]">
      <Navbar onOpenCommandMenu={() => setCommandMenuOpen(true)} />
      <CommandMenu isOpen={commandMenuOpen} onClose={() => setCommandMenuOpen(false)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs font-bold text-black dark:text-white hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        {/* Header */}
        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 sm:p-8 space-y-4 font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black dark:border-zinc-600 pb-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">— STUDIO</span>
            <div className="flex items-center gap-2">
              <span className="bg-amber-100 dark:bg-transparent border border-amber-400 text-amber-900 dark:text-amber-400 px-2 py-0.5 font-bold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" /> RAG TUNER INCLUDED
              </span>
              <span className="bg-black text-white px-2 py-0.5 font-bold">NO UPLOAD</span>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              Online MD & RAG <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">Studio.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              Create, edit, auto-save, and tune Markdown documents in several tabs, with a token estimate and export to PDF, Word and more.
            </p>
          </div>
        </div>

        {/* Multi-Tab Navigation Bar */}
        <div className="border border-black dark:border-zinc-600 bg-zinc-100 dark:bg-zinc-900 p-2 space-y-2 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Tabs List */}
            <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-1">
              {tabs.map((tab) => (
                <div
                  key={tab.id}
                  onClick={() => setActiveTabId(tab.id)}
                  className={`px-3 py-1.5 border border-black dark:border-zinc-600 flex items-center gap-2 font-bold cursor-pointer transition-colors ${
                    activeTab?.id === tab.id
                      ? "bg-black text-white"
                      : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  {editingTabId === tab.id ? (
                    <input
                      type="text"
                      aria-label="Document name"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={() => handleRenameTab(tab.id, editingName)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRenameTab(tab.id, editingName);
                        if (e.key === "Escape") setEditingTabId(null);
                      }}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                      className="bg-white dark:bg-[#121215] text-black dark:text-white border border-zinc-400 px-1 font-mono text-xs w-[110px] focus:outline-none"
                    />
                  ) : (
                    <span
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingTabId(tab.id);
                        setEditingName(tab.name);
                      }}
                      title="Double-click to rename"
                      className="truncate max-w-[120px]"
                    >
                      {tab.name}
                    </span>
                  )}
                  {tabs.length > 1 && (
                    <button
                      onClick={(e) => handleCloseTab(tab.id, e)}
                      aria-label={`Close ${tab.name}`}
                      className="p-0.5 hover:bg-zinc-700 hover:text-white rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}

              <button
                onClick={handleNewTab}
                className="px-2.5 py-1.5 bg-white dark:bg-[#121215] text-black dark:text-white border border-black dark:border-zinc-600 font-bold hover:bg-black hover:text-white dark:hover:bg-zinc-800 flex items-center gap-1 transition-colors cursor-pointer"
                title="Open new tab in studio"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Tab</span>
              </button>
            </div>

            {/* Action Buttons: New Window & Upload */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleOpenInNewBrowserTab}
                className="px-3 py-1.5 bg-amber-50 dark:bg-transparent text-black dark:text-white border border-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/40 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Open another document in a new browser window"
              >
                <ExternalLink className="w-3.5 h-3.5 text-amber-700" />
                <span>Open in New Window</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.markdown,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-black text-white border border-black dark:border-zinc-600 font-bold flex items-center gap-1.5 hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload .MD File</span>
              </button>
            </div>
          </div>
        </div>

        {/* Is it saved, and can a closed tab come back */}
        <div className="!mt-2 min-h-7 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-black dark:text-white">
          <div role="status" className="flex items-center gap-1.5">
            {(!ready || saveState === "saving") && <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>{ready ? "Saving..." : "Opening your documents..."}</span></>}
            {ready && saveState === "saved" && <><Check className="w-3.5 h-3.5 text-emerald-600" /><span>Saved</span></>}
            {ready && saveState === "failed" && (
              <button onClick={handleRescue} className="px-3 py-1.5 bg-red-600 text-white border border-black dark:border-zinc-600 font-bold flex items-center gap-1.5 hover:bg-red-700 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Not saved, download it now</span>
              </button>
            )}
          </div>
          {closed.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="truncate max-w-[180px]">Closed {closed[closed.length - 1].name}</span>
              <button onClick={handleUndoClose} className="px-2.5 py-1 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 font-bold flex items-center gap-1 hover:bg-black hover:text-white cursor-pointer">
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
              <button onClick={() => setClosed([])} aria-label="Forget closed tabs" className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <ProblemNote text={problem} />

        {/* Markdown Editor Workspace */}
        {ready && activeTab ? (
          <MarkdownEditor
            key={activeTab.id}
            docId={activeTab.id}
            initialValue={activeTab.content}
            filename={activeTab.name}
            onContentChange={(content) => update(activeTab.id, { content })}
          />
        ) : (
          <div className="min-h-[600px] border border-black dark:border-zinc-600 bg-white dark:bg-[#121215]" />
        )}
      </main>

      <Footer />
    </div>
  );
}
