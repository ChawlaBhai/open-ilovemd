"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, X } from "lucide-react";

interface CommandMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const TOOLS_LIST = [
  { name: "📝 Online MD & RAG Studio", desc: "Create, upload, edit, and auto-save Markdown & TXT files in browser", href: "/online-md-editor", category: "Editor" },
  { name: "🛡️ Smart PII Redaction Studio", desc: "Find and hide emails, phone numbers, tax IDs, card numbers and passwords", href: "/online-md-editor", category: "Privacy" },
  { name: "PDF to Markdown", desc: "Extract text, headings & structure from PDF documents", href: "/pdf-to-md", category: "Converter" },
  { name: "Word DOCX to Markdown", desc: "Convert Microsoft Word documents preserving formatting & tables", href: "/docx-to-md", category: "Converter" },
  { name: "Excel / CSV to Markdown", desc: "Convert spreadsheets into clean Markdown tables", href: "/excel-to-md", category: "Converter" },
  { name: "JSON / XML to Markdown", desc: "Structure JSON trees or XML files into Markdown blocks", href: "/json-to-md", category: "Converter" },
  { name: "Image to Markdown", desc: "Read the words in a picture (OCR, English)", href: "/image-to-md", category: "Converter" },
  { name: "HTML to Markdown", desc: "Strip clutter and extract clean semantic Markdown from webpages", href: "/html-to-md", category: "Converter" },
  { name: "🎥 YouTube to Markdown", desc: "Turn a YouTube transcript or subtitle file into timed Markdown", href: "/youtube-to-md", category: "Converter" },
  { name: "🌐 URL to Markdown Scraper", desc: "Extract clean semantic Markdown content from any website URL", href: "/url-to-md", category: "Converter" },
  { name: "Markdown to PDF", desc: "Render formatted Markdown into vector PDF documents", href: "/md-to-pdf", category: "Export" },
  { name: "Markdown to DOCX", desc: "Convert Markdown to Word-compatible DOCX documents", href: "/md-to-docx", category: "Export" },
  { name: "Markdown to Image Card", desc: "Generate visual PNG snippet cards for social sharing", href: "/md-to-image", category: "Export" },
  { name: "Batch Conversion Suite", desc: "Convert multiple files simultaneously into a single ZIP archive", href: "/batch", category: "Batch" },
];

export default function CommandMenu({ isOpen, onClose }: CommandMenuProps) {
  const [query, setQuery] = useState("");
  const [shortcutText, setShortcutText] = useState("Cmd+K");
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isWin = /Win/i.test(navigator.userAgent || navigator.platform);
      if (isWin) {
        setShortcutText("Win+K");
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = TOOLS_LIST.filter(
    (t) =>
      t.name.toLowerCase().includes(query.toLowerCase()) ||
      t.desc.toLowerCase().includes(query.toLowerCase()) ||
      t.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (href: string) => {
    router.push(href);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 p-4">
      <div className="bg-white dark:bg-[#121215] border-2 border-black dark:border-zinc-600 w-full max-w-xl shadow-[4px_4px_0px_#000000] overflow-hidden text-black dark:text-white font-sans">
        <div className="p-4 border-b-2 border-black dark:border-zinc-600 flex items-center gap-3 font-mono">
          <Search className="w-5 h-5 text-black dark:text-white shrink-0" />
          <input
            aria-label="Search tools and pages"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search tools or guides (${shortcutText})...`}
            className="w-full bg-transparent text-sm text-black dark:text-white focus:outline-none placeholder:text-zinc-500 font-bold"
            autoFocus
          />
          <button
            onClick={onClose}
            className="p-1 hover:bg-black hover:text-white border border-black dark:border-zinc-600 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-zinc-200">
          {filtered.length === 0 ? (
            <div className="p-8 text-center font-mono text-xs text-zinc-500">
              No tools matching &quot;{query}&quot;.
            </div>
          ) : (
            filtered.map((tool, idx) => (
              <div
                key={idx}
                onClick={() => handleSelect(tool.href)}
                className="p-3 hover:bg-black hover:text-white flex items-center justify-between cursor-pointer group transition-colors font-mono text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-black dark:text-white group-hover:text-white">{tool.name}</span>
                    <span className="bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white dark:bg-transparent text-black dark:text-white border border-black dark:border-zinc-600 group-hover:bg-zinc-800 group-hover:text-white text-[10px] px-1.5 py-0.2">
                      {tool.category}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-300 mt-0.5 font-sans">
                    {tool.desc}
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2 text-white" />
              </div>
            ))
          )}
        </div>

        <div className="bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white dark:bg-transparent p-2.5 border-t border-black dark:border-zinc-600 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 flex justify-between items-center">
          <span>Press <code>ESC</code> to close</span>
          <span>Shortcut: <strong>{shortcutText}</strong></span>
        </div>
      </div>
    </div>
  );
}
