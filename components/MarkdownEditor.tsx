"use client";

import React, { useState, useEffect, useRef } from "react";
import { markdownToSafeHtml } from "@/lib/cleanHtml";
import confetti from "canvas-confetti";
import {
  Copy,
  Download,
  Eye,
  FileCode,
  Sparkles,
  Check,
  FileType,
  FileSpreadsheet,
  FileText,
  ShieldCheck,
  Zap,
  Lock,
  EyeOff,
  Search,
  ChevronUp,
  ChevronDown,
  X,
  Plus,
  Undo2,
  Redo2
} from "lucide-react";
import { calculateRAGMetrics } from "@/lib/ragOptimizer";
import { exportMarkdownToDocx, exportMarkdownToPdf, exportMarkdownTablesToExcel } from "@/lib/converters/fromMarkdown";
import {
  detectSensitiveData,
  redactSelectedItems,
  autoCleanMarkdown,
  SensitiveItemMatch
} from "@/lib/redactor";

interface MarkdownEditorProps {
  initialValue?: string;
  filename?: string;
  onContentChange?: (val: string) => void;
  /** Which document this is. With it, Undo still works after switching to another document and back. */
  docId?: string;
}

/** The text before (or after) a tool changed it. */
interface Step { label: string; text: string }
interface Steps { undo: Step[]; redo: Step[] }
const NO_STEPS: Steps = { undo: [], redo: [] };
const stepsOf = new Map<string, Steps>();

export default function MarkdownEditor({
  initialValue = "# Sample Markdown Document\n\nWelcome to **ILoveMD**! Edit or convert your document below.",
  filename = "document.md",
  onContentChange,
  docId,
}: MarkdownEditorProps) {
  const [markdown, setMarkdown] = useState(initialValue);
  const [htmlPreview, setHtmlPreview] = useState("");
  const [activeTab, setActiveTab] = useState<"split" | "editor" | "preview">("split");
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Search / Find Bar States
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentMatchIdx, setCurrentMatchIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Redaction Drawer States
  const [redactDrawerOpen, setRedactDrawerOpen] = useState(false);
  const [redactStyle, setRedactStyle] = useState<"label" | "block" | "asterisk">("label");
  const [customWordInput, setCustomWordInput] = useState("");
  const [customWords, setCustomWords] = useState<string[]>([]);
  const [selectedItemsMap, setSelectedItemsMap] = useState<Record<string, boolean>>({});

  const metrics = calculateRAGMetrics(markdown);
  const detectionResult = detectSensitiveData(markdown, customWords);

  const [steps, setSteps] = useState<Steps>(() => (docId && stepsOf.get(docId)) || NO_STEPS);
  const keepSteps = (next: Steps) => {
    setSteps(next);
    if (docId) stepsOf.set(docId, next);
  };

  // Sync state if initialValue changes externally
  useEffect(() => {
    setMarkdown(initialValue);
    // Without a docId, a new initial text is another file.
    if (!docId) setSteps(NO_STEPS);
  }, [initialValue, docId]);

  // Sync default selection map when detected items change
  useEffect(() => {
    const newMap: Record<string, boolean> = {};
    detectionResult.items.forEach((item) => {
      newMap[item.id] = selectedItemsMap[item.id] !== undefined ? selectedItemsMap[item.id] : true;
    });
    setSelectedItemsMap(newMap);
  }, [markdown, customWords.length]);

  // Update HTML Preview when markdown text changes
  useEffect(() => {
    try {
      setHtmlPreview(markdownToSafeHtml(markdown));
    } catch {
      setHtmlPreview("<p class='text-red-600 dark:text-red-400 font-bold'>Error parsing Markdown syntax.</p>");
    }
  }, [markdown]);

  const handleTextChange = (newVal: string) => {
    setMarkdown(newVal);
    if (onContentChange) {
      onContentChange(newVal);
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    confetti({ particleCount: 30, spread: 60, origin: { y: 0.8 } });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMd = () => {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.endsWith(".md") ? filename : `${filename}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const [exporting, setExporting] = useState(false);
  const handleExport = async (what: string, run: () => Promise<void>) => {
    setExporting(true);
    showToast(`Making your ${what} file...`);
    try {
      await run();
      showToast(`✓ ${what} file downloaded`);
    } catch (e) {
      showToast(e instanceof Error && /internet/.test(e.message) ? e.message : `❌ The ${what} file couldn't be made. Please try once more.`);
    } finally {
      setExporting(false);
    }
  };

  /** A tool changes the whole text. What was there before can be brought back. */
  const applyTool = (label: string, text: string) => {
    if (text === markdown) return;
    keepSteps({ undo: [...steps.undo, { label, text: markdown }].slice(-20), redo: [] });
    handleTextChange(text);
  };

  // The text on screen moves to the other list, so typing done after the tool is never lost either.
  const stepBack = (from: "undo" | "redo") => {
    const to = from === "undo" ? "redo" : "undo", step = steps[from][steps[from].length - 1];
    if (!step) return;
    keepSteps({ ...steps, [from]: steps[from].slice(0, -1), [to]: [...steps[to], { label: step.label, text: markdown }] });
    handleTextChange(step.text);
  };

  const handleAutoClean = () => {
    applyTool("Auto-Clean", autoCleanMarkdown(markdown, filename));
    showToast("✓ Markdown Auto-Cleaned & Formatted!");
  };

  // Selective Redaction Handler
  const handleApplySelectiveRedaction = () => {
    const itemsToProcess = detectionResult.items.map((item) => ({
      ...item,
      selected: selectedItemsMap[item.id] ?? true,
    }));

    const selectedCount = itemsToProcess.filter((i) => i.selected).length;

    if (selectedCount === 0) {
      showToast("❌ No items selected for redaction");
      return;
    }

    const redacted = redactSelectedItems(markdown, itemsToProcess, redactStyle);
    applyTool("Redact", redacted);
    confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
    showToast(`✓ Redacted ${selectedCount} Selected Item(s)!`);
  };

  // Toggle Item Selection
  const toggleItemSelection = (id: string) => {
    setSelectedItemsMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Global Select / Deselect All
  const handleSelectAll = (select: boolean) => {
    const newMap: Record<string, boolean> = {};
    detectionResult.items.forEach((item) => {
      newMap[item.id] = select;
    });
    setSelectedItemsMap(newMap);
  };

  // Category Toggle
  const handleToggleCategory = (type: string, select: boolean) => {
    const newMap = { ...selectedItemsMap };
    detectionResult.items.forEach((item) => {
      if (item.type === type) {
        newMap[item.id] = select;
      }
    });
    setSelectedItemsMap(newMap);
  };

  const handleAddCustomWord = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customWordInput.trim();
    if (clean && !customWords.includes(clean)) {
      setCustomWords([...customWords, clean]);
      setCustomWordInput("");
    }
  };

  const handleRemoveCustomWord = (word: string) => {
    setCustomWords(customWords.filter((w) => w !== word));
  };

  // Search Logic
  const getSearchMatches = () => {
    if (!searchQuery.trim()) return [];
    const matches: number[] = [];
    const escaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "gi");
    let match;
    while ((match = regex.exec(markdown)) !== null) {
      matches.push(match.index);
    }
    return matches;
  };

  const searchMatches = getSearchMatches();

  const handleNextMatch = () => {
    if (searchMatches.length === 0) return;
    const nextIdx = (currentMatchIdx + 1) % searchMatches.length;
    setCurrentMatchIdx(nextIdx);
    jumpToMatch(searchMatches[nextIdx]);
  };

  const handlePrevMatch = () => {
    if (searchMatches.length === 0) return;
    const prevIdx = (currentMatchIdx - 1 + searchMatches.length) % searchMatches.length;
    setCurrentMatchIdx(prevIdx);
    jumpToMatch(searchMatches[prevIdx]);
  };

  const jumpToMatch = (charIndex: number) => {
    if (textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(charIndex, charIndex + searchQuery.length);
    }
  };

  const handleJumpToRedactItem = (item: SensitiveItemMatch) => {
    if (!textareaRef.current) return;
    const lines = markdown.split("\n");
    let charPos = 0;
    for (let i = 0; i < Math.min(item.line - 1, lines.length); i++) {
      charPos += lines[i].length + 1;
    }
    const targetLineText = lines[item.line - 1] || "";
    const offset = targetLineText.indexOf(item.value);
    if (offset !== -1) {
      charPos += offset;
    }

    textareaRef.current.focus();
    textareaRef.current.setSelectionRange(charPos, charPos + item.value.length);

    const approxLineHeight = 22;
    textareaRef.current.scrollTop = Math.max(0, (item.line - 4) * approxLineHeight);
  };

  return (
    <div className="w-full border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] space-y-0 text-black dark:text-white font-sans relative">
      {/* Toast Notification Alert */}
      {toastMsg && (
        <div className="absolute top-16 right-4 z-30 bg-black text-white px-3 py-1.5 sm:px-4 sm:py-2 font-mono text-[10px] sm:text-xs font-bold border border-white shadow-lg animate-bounce">
          {toastMsg}
        </div>
      )}

      {/* RAG Token Metrics Bar */}
      <div className="bg-[#09090b] text-white p-2.5 sm:p-3 font-mono text-[10px] sm:text-xs flex flex-wrap items-center justify-between gap-2 border-b border-black dark:border-zinc-600">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
          <div className="flex items-center gap-1 font-bold text-amber-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>RAG TOKENS:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            <span className="bg-zinc-800 text-white px-1.5 py-0.5 border border-zinc-700 font-bold">
              GPT-4: ~{metrics.estimatedTokensGpt}
            </span>
            <span className="bg-zinc-800 text-white px-1.5 py-0.5 border border-zinc-700 font-bold">
              Claude: ~{metrics.estimatedTokensClaude}
            </span>
            <span className="bg-zinc-800 text-white px-1.5 py-0.5 border border-zinc-700 font-bold">
              Llama: ~{metrics.estimatedTokensLlama}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-xs text-zinc-300 font-mono">
          <span>Chars: <strong className="text-white">{metrics.characterCount}</strong></span>
          <span>•</span>
          <span>Words: <strong className="text-white">{metrics.wordCount}</strong></span>
        </div>
      </div>

      {/* Editor Action Bar */}
      <div className="bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white dark:bg-zinc-900 p-2 border-b border-black dark:border-zinc-600 flex flex-col md:flex-row md:items-center justify-between gap-3 text-[11px] sm:text-xs font-mono">
        {/* Left Side: View Tabs & Power Tools */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Tabs */}
          <div className="flex items-center gap-0.5 sm:gap-1 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 p-0.5 shrink-0">
            <button
              onClick={() => setActiveTab("split")}
              className={`px-2 py-1 flex items-center gap-1 font-bold text-[10px] sm:text-xs ${
                activeTab === "split" ? "bg-black text-white" : "text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <FileCode className="w-3 h-3" />
              <span>Split</span>
            </button>
            <button
              onClick={() => setActiveTab("editor")}
              className={`px-2 py-1 flex items-center gap-1 font-bold text-[10px] sm:text-xs ${
                activeTab === "editor" ? "bg-black text-white" : "text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <span>Raw MD</span>
            </button>
            <button
              onClick={() => setActiveTab("preview")}
              className={`px-2 py-1 flex items-center gap-1 font-bold text-[10px] sm:text-xs ${
                activeTab === "preview" ? "bg-black text-white" : "text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Preview</span>
            </button>
          </div>

          {/* Consolidated Power Tools */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handleAutoClean}
              className="px-2.5 py-1 bg-amber-200 border border-black dark:border-zinc-600 text-black font-bold flex items-center gap-1.5 hover:bg-amber-300 transition-colors text-[10px] sm:text-xs cursor-pointer shrink-0 shadow-[1px_1px_0px_#000]"
              title="Automatically normalize headings, remove HTML noise, and inject YAML frontmatter"
            >
              <Zap className="w-3.5 h-3.5 text-amber-700" />
              <span>⚡ Auto-Clean</span>
            </button>

            <button
              onClick={() => setRedactDrawerOpen(!redactDrawerOpen)}
              className={`px-2.5 py-1 font-bold flex items-center gap-1.5 border border-black dark:border-zinc-600 text-[10px] sm:text-xs cursor-pointer shrink-0 transition-colors shadow-[1px_1px_0px_#000] ${
                redactDrawerOpen
                  ? "bg-red-600 text-white"
                  : detectionResult.total > 0
                  ? "bg-red-100 dark:bg-red-900/40 text-red-900 dark:text-red-200 border-red-500 animate-pulse"
                  : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700"
              }`}
              aria-expanded={redactDrawerOpen}
              aria-describedby="redact-note"
              title="Find and mask sensitive data"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span>🛡️ Redact Data</span>
              {detectionResult.total > 0 && (
                <span className="bg-red-600 text-white text-[9px] px-1 py-0.2 font-extrabold rounded-full">
                  {detectionResult.total}
                </span>
              )}
            </button>

            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className={`px-2.5 py-1 font-bold flex items-center gap-1 border border-black dark:border-zinc-600 text-[10px] sm:text-xs cursor-pointer shrink-0 transition-colors shadow-[1px_1px_0px_#000] ${
                searchOpen ? "bg-black text-white" : "bg-white dark:bg-[#121215] text-black dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700"
              }`}
              title="Search for any word or line in the document"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Find Text</span>
            </button>

            {(["undo", "redo"] as const).map((way) => steps[way].length > 0 && (
              <button
                key={way}
                onClick={() => stepBack(way)}
                className="px-2.5 py-1 bg-white dark:bg-[#121215] text-black dark:text-white font-bold flex items-center gap-1 border border-black dark:border-zinc-600 text-[10px] sm:text-xs cursor-pointer shrink-0 transition-colors shadow-[1px_1px_0px_#000] hover:bg-zinc-200 dark:hover:bg-zinc-700"
              >
                {way === "undo" ? <Undo2 className="w-3.5 h-3.5" /> : <Redo2 className="w-3.5 h-3.5" />}
                <span>{way === "undo" ? "Undo" : "Redo"} {steps[way][steps[way].length - 1].label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Side: Export & Copy */}
        <div className="flex flex-wrap items-center gap-1.5 justify-between md:justify-end">
          <div className="flex flex-wrap items-center gap-1">
            <button
              onClick={handleCopy}
              className="px-2.5 py-1 bg-black text-white font-bold flex items-center gap-1 border border-black dark:border-zinc-600 hover:bg-zinc-800 text-[10px] sm:text-xs cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? "Copied!" : "Copy MD"}</span>
            </button>
            <button
              onClick={handleDownloadMd}
              className="px-2.5 py-1 bg-emerald-700 text-white font-bold flex items-center gap-1 border border-emerald-800 hover:bg-emerald-800 text-[10px] sm:text-xs cursor-pointer shrink-0"
            >
              <Download className="w-3 h-3" />
              <span>Download .MD</span>
            </button>
          </div>

          <div className="flex items-center border-l border-zinc-400 pl-1.5 ml-1.5 space-x-1.5">
            <button
              onClick={() => handleExport("PDF", () => exportMarkdownToPdf(markdown, filename.replace(/\.[^/.]+$/, "") + ".pdf"))}
              aria-label="Export as PDF"
              disabled={exporting}
              className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-transparent hover:border-black dark:border-zinc-600 cursor-pointer shrink-0"
              title="Export as PDF"
            >
              <FileText className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
            </button>
            <button
              onClick={() => handleExport("Word", () => exportMarkdownToDocx(markdown, filename.replace(/\.[^/.]+$/, "") + ".docx"))}
              aria-label="Export as Word"
              disabled={exporting}
              className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-transparent hover:border-black dark:border-zinc-600 cursor-pointer shrink-0"
              title="Export as Word DOCX"
            >
              <FileType className="w-3.5 h-3.5 text-blue-600" />
            </button>
            <button
              onClick={() => exportMarkdownTablesToExcel(markdown, filename.replace(/\.[^/.]+$/, "") + ".xlsx")}
              className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-transparent hover:border-black dark:border-zinc-600 cursor-pointer shrink-0"
              title="Export Tables as Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            </button>
          </div>
        </div>
      </div>

      <p id="redact-note" className="px-2 sm:px-3 py-1.5 border-b border-black dark:border-zinc-600 bg-white dark:bg-[#121215] font-sans text-[11px] text-zinc-600 dark:text-zinc-400">
        Redact Data finds emails, phone numbers, tax IDs, card and bank numbers, passwords and patient IDs. It does not find names or addresses: open it and add those by hand.
      </p>

      {/* In-Studio Search & Find Bar */}
      {searchOpen && (
        <div className="bg-amber-100 dark:bg-amber-900/60 border-b border-black dark:border-zinc-600 p-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs animate-fade-in">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-black dark:text-white shrink-0" />
            <input
              type="text"
              aria-label="Find in the document"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentMatchIdx(0);
              }}
              placeholder="Search word, phrase, or line..."
              className="flex-1 p-1 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 text-xs font-mono focus:outline-none"
              autoFocus
            />
            <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 shrink-0">
              {searchMatches.length > 0
                ? `${currentMatchIdx + 1} of ${searchMatches.length} matches`
                : searchQuery
                ? "0 matches"
                : ""}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handlePrevMatch}
              disabled={searchMatches.length === 0}
              className="p-1 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-40"
              title="Previous Match"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleNextMatch}
              disabled={searchMatches.length === 0}
              className="p-1 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-40"
              title="Next Match"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setSearchOpen(false);
                setSearchQuery("");
              }}
              className="p-1 text-black dark:text-white font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Interactive Granular Redaction Studio Drawer */}
      {redactDrawerOpen && (
        <div className="bg-red-50/90 dark:bg-red-950/40 border-b-2 border-red-600 dark:border-red-500 p-3 sm:p-4 space-y-3 font-mono text-xs text-black dark:text-white animate-fade-in">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-200 pb-2">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span className="font-bold uppercase text-red-900 dark:text-red-200">
                Find and hide private data
              </span>
              <span className="bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 border border-red-300 text-[10px] px-2 py-0.5 font-bold">
                Granular Selection Enabled
              </span>
            </div>
            <button
              onClick={() => setRedactDrawerOpen(false)}
              className="text-zinc-500 hover:text-black dark:text-white font-bold p-1"
            >
              ✕ Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Column 1: Controls & Category Toggles */}
            <div className="bg-white dark:bg-[#121215] border border-red-300 p-3 space-y-3">
              <div className="flex justify-between items-center border-b border-zinc-100 pb-1">
                <span className="font-bold text-red-950 uppercase">Category Filters</span>
                <div className="flex gap-2 text-[10px]">
                  <button onClick={() => handleSelectAll(true)} className="text-blue-700 font-bold hover:underline">
                    Select All
                  </button>
                  <span>|</span>
                  <button onClick={() => handleSelectAll(false)} className="text-zinc-600 dark:text-zinc-400 font-bold hover:underline">
                    Deselect All
                  </button>
                </div>
              </div>

              {/* Category Checkboxes */}
              <div className="space-y-1.5 text-[11px] font-sans">
                {detectionResult.breakdown.emails > 0 && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={detectionResult.items.filter(i => i.type === "email").every(i => selectedItemsMap[i.id] !== false)}
                      onChange={(e) => handleToggleCategory("email", e.target.checked)}
                    />
                    <span>Emails ({detectionResult.breakdown.emails})</span>
                  </label>
                )}
                {detectionResult.breakdown.phones > 0 && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={detectionResult.items.filter(i => i.type === "phone").every(i => selectedItemsMap[i.id] !== false)}
                      onChange={(e) => handleToggleCategory("phone", e.target.checked)}
                    />
                    <span>Phones ({detectionResult.breakdown.phones})</span>
                  </label>
                )}
                {detectionResult.breakdown.taxIds > 0 && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={detectionResult.items.filter(i => i.type === "taxId").every(i => selectedItemsMap[i.id] !== false)}
                      onChange={(e) => handleToggleCategory("taxId", e.target.checked)}
                    />
                    <span>Tax IDs / SSN / PAN ({detectionResult.breakdown.taxIds})</span>
                  </label>
                )}
                {detectionResult.breakdown.bankAccounts > 0 && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={detectionResult.items.filter(i => i.type === "bankAccount").every(i => selectedItemsMap[i.id] !== false)}
                      onChange={(e) => handleToggleCategory("bankAccount", e.target.checked)}
                    />
                    <span>Bank Accounts / IBAN ({detectionResult.breakdown.bankAccounts})</span>
                  </label>
                )}
                {detectionResult.breakdown.secrets > 0 && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={detectionResult.items.filter(i => i.type === "secret").every(i => selectedItemsMap[i.id] !== false)}
                      onChange={(e) => handleToggleCategory("secret", e.target.checked)}
                    />
                    <span>Passwords & Keys ({detectionResult.breakdown.secrets})</span>
                  </label>
                )}
                {detectionResult.breakdown.patientIds > 0 && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={detectionResult.items.filter(i => i.type === "patientId").every(i => selectedItemsMap[i.id] !== false)}
                      onChange={(e) => handleToggleCategory("patientId", e.target.checked)}
                    />
                    <span>Patient IDs / MRN ({detectionResult.breakdown.patientIds})</span>
                  </label>
                )}
              </div>

              {/* Custom Word Input */}
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-700 space-y-1.5">
                <label htmlFor="redact-word" className="block font-bold text-black dark:text-white uppercase text-[10px]">Custom Word / Name to Redact:</label>
                <form onSubmit={handleAddCustomWord} className="flex gap-1">
                  <input
                    type="text"
                    id="redact-word"
                    value={customWordInput}
                    onChange={(e) => setCustomWordInput(e.target.value)}
                    placeholder="e.g. Dr. John, Acme"
                    className="flex-1 p-1 border border-black dark:border-zinc-600 text-xs font-sans focus:outline-none"
                  />
                  <button type="submit" aria-label="Add word" className="px-2 bg-black text-white font-bold uppercase border border-black dark:border-zinc-600 text-xs">
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </form>

                {customWords.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {customWords.map((word, idx) => (
                      <span
                        key={idx}
                        className="bg-red-100 dark:bg-red-900/40 text-red-900 dark:text-red-200 border border-red-300 px-1.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1"
                      >
                        <span>{word}</span>
                        <button onClick={() => handleRemoveCustomWord(word)} aria-label={`Remove ${word}`} className="text-red-700 hover:text-black dark:text-white">
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Column 2: Itemized Checklist of Matches */}
            <div className="bg-white dark:bg-[#121215] border border-red-300 p-3 space-y-2 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center border-b border-zinc-100 pb-1 mb-2 font-bold text-red-950 uppercase">
                  <span>Detected Matches Checklist</span>
                  <span className="text-red-600 dark:text-red-400 font-extrabold">{detectionResult.total}</span>
                </div>

                <div className="max-h-[160px] overflow-y-auto space-y-1 pr-1 font-sans text-xs">
                  {detectionResult.items.length === 0 ? (
                    <div className="text-zinc-500 text-center py-6 font-mono text-[11px]">
                      Nothing found. Names and addresses are never found by themselves: add them on the left.
                    </div>
                  ) : (
                    detectionResult.items.map((item) => {
                      const isChecked = selectedItemsMap[item.id] !== false;
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between p-1.5 border text-[11px] cursor-pointer transition-colors ${
                            isChecked ? "bg-red-50 dark:bg-red-900/20 border-red-300 font-medium hover:bg-red-100 dark:hover:bg-red-900/60 dark:bg-red-900/40" : "bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-400 line-through"
                          }`}
                        >
                          <div className="flex items-center gap-2 overflow-hidden pr-2 flex-1" onClick={() => handleJumpToRedactItem(item)}>
                            <input
                              type="checkbox"
                              aria-label={`Redact ${item.value}`}
                              checked={isChecked}
                              onChange={(e) => {
                                e.stopPropagation();
                                toggleItemSelection(item.id);
                              }}
                            />
                            <span className="font-mono text-[9px] bg-red-200 dark:bg-red-800/40 text-red-900 dark:text-red-200 px-1 font-bold shrink-0">
                              L{item.line}
                            </span>
                            <span className="truncate hover:underline" title="Click to jump & view line in editor">{item.value}</span>
                          </div>
                          <span className="font-mono text-[9px] bg-zinc-200 text-zinc-800 dark:text-zinc-300 px-1 shrink-0 uppercase">
                            {item.typeLabel}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Column 3: Redaction Action & Style */}
            <div className="bg-white dark:bg-[#121215] border border-red-300 p-3 space-y-3 flex flex-col justify-between">
              <div>
                <span className="block font-bold text-black dark:text-white uppercase mb-1">Redaction Style:</span>
                <div className="flex gap-1.5 text-[10px]">
                  <button
                    onClick={() => setRedactStyle("label")}
                    className={`flex-1 py-1 font-bold border border-black dark:border-zinc-600 ${
                      redactStyle === "label" ? "bg-black text-white" : "bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white"
                    }`}
                  >
                    [REDACTED TYPE]
                  </button>
                  <button
                    onClick={() => setRedactStyle("block")}
                    className={`flex-1 py-1 font-bold border border-black dark:border-zinc-600 ${
                      redactStyle === "block" ? "bg-black text-white" : "bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white"
                    }`}
                  >
                    ████████ Black
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 flex justify-between">
                  <span>Selected Items:</span>
                  <strong className="text-black dark:text-white font-bold">
                    {detectionResult.items.filter((i) => selectedItemsMap[i.id] !== false).length} of {detectionResult.total}
                  </strong>
                </div>

                <button
                  onClick={handleApplySelectiveRedaction}
                  className="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-bold uppercase border border-black dark:border-zinc-600 transition-colors flex items-center justify-center gap-1.5 shadow-[2px_2px_0px_#000] cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Redact Selected Items</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[400px] h-auto lg:h-[600px] divide-y lg:divide-y-0 lg:divide-x divide-black">
        {(activeTab === "split" || activeTab === "editor") && (
          <div className={`flex flex-col h-[350px] lg:h-full bg-white dark:bg-[#121215] ${activeTab === "editor" ? "lg:col-span-2 h-[500px]" : ""}`}>
            <div className="bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white dark:bg-zinc-900 px-3 py-1 font-mono text-[10px] sm:text-[11px] font-bold text-black dark:text-white uppercase border-b border-black dark:border-zinc-600">
              Raw Markdown Workspace
            </div>
            <textarea
              ref={textareaRef}
              aria-label="Markdown text"
              value={markdown}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder="Type or paste Markdown here..."
              className="w-full flex-1 p-3 sm:p-4 font-mono text-xs sm:text-sm bg-white dark:bg-[#121215] text-black dark:text-white resize-none focus:outline-none leading-relaxed"
            />
          </div>
        )}

        {(activeTab === "split" || activeTab === "preview") && (
          <div className={`flex flex-col h-[350px] lg:h-full bg-white dark:bg-[#121215] overflow-hidden ${activeTab === "preview" ? "lg:col-span-2 h-[500px]" : ""}`}>
            <div className="bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white dark:bg-zinc-900 px-3 py-1 font-mono text-[10px] sm:text-[11px] font-bold text-black dark:text-white uppercase border-b border-black dark:border-zinc-600 flex justify-between items-center">
              <span>Formatted Preview</span>
              <span className="text-[10px] text-emerald-700 font-bold">HTML Rendered</span>
            </div>
            <div
              dangerouslySetInnerHTML={{ __html: htmlPreview }}
              className="[contain:paint] p-4 sm:p-6 overflow-y-auto flex-1 prose-brutalist max-w-none font-sans text-black dark:text-white"
            />
          </div>
        )}
      </div>
    </div>
  );
}
