"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Command, Sparkles, Globe, Menu, X } from "lucide-react";
import Logo from "./Logo";
import PrivacyBadge from "./PrivacyBadge";
import ThemeToggle from "./ThemeToggle";
import CommandMenu from "./CommandMenu";

interface NavbarProps {
  /** Leave it out and the bar opens a command menu of its own. */
  onOpenCommandMenu?: () => void;
}

export default function Navbar({ onOpenCommandMenu }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ownMenuOpen, setOwnMenuOpen] = useState(false);
  const openMenu = useCallback(() => (onOpenCommandMenu ? onOpenCommandMenu() : setOwnMenuOpen(true)), [onOpenCommandMenu]);
  const [shortcutLabel, setShortcutLabel] = useState("Cmd+K");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isWin = /Win/i.test(navigator.userAgent || navigator.platform);
      if (isWin) {
        setShortcutLabel("Ctrl+K");
      }
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === "k" || e.code === "KeyK")) {
        e.preventDefault();
        e.stopPropagation();
        openMenu();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [openMenu]);

  return (
    <>
    {!onOpenCommandMenu && <CommandMenu isOpen={ownMenuOpen} onClose={() => setOwnMenuOpen(false)} />}
    <header className="sticky top-0 z-40 bg-white dark:bg-[#121215] border-b border-black dark:border-zinc-600">
      {/* Top Utility Bar */}
      <div className="border-b border-zinc-200 dark:border-zinc-700 px-3 sm:px-4 py-1 flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] text-zinc-600 dark:text-zinc-400 uppercase">
        <div className="flex items-center gap-1 sm:gap-2 truncate">
          <span className="font-bold text-black dark:text-white">• IN YOUR BROWSER</span>
          <span className="hidden md:inline">DOCUMENTS TO MARKDOWN FOR LANGUAGE MODELS</span>
        </div>
        <div className="flex items-center gap-1 font-bold text-black dark:text-white shrink-0">
          <span>FREE · NO ACCOUNT</span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Logo size="md" />
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 font-mono text-xs font-bold uppercase">
          <Link
            href="/pdf-to-md"
            className="px-2.5 py-1.5 hover:bg-black hover:text-white border border-transparent hover:border-black dark:border-zinc-600 transition-colors"
          >
            PDF→MD
          </Link>
          <Link
            href="/docx-to-md"
            className="px-2.5 py-1.5 hover:bg-black hover:text-white border border-transparent hover:border-black dark:border-zinc-600 transition-colors"
          >
            DOCX→MD
          </Link>
          <Link
            href="/excel-to-md"
            className="px-2.5 py-1.5 hover:bg-black hover:text-white border border-transparent hover:border-black dark:border-zinc-600 transition-colors"
          >
            XLSX→MD
          </Link>
          <Link
            href="/online-md-editor"
            className="px-2.5 py-1.5 bg-orange-50 dark:bg-transparent border border-orange-300 hover:bg-black hover:text-white hover:border-black dark:border-zinc-600 flex items-center gap-1 transition-colors text-black dark:text-white"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            <span>Studio</span>
          </Link>
          <Link
            href="/extension"
            className="px-2.5 py-1.5 bg-zinc-900 text-white hover:bg-zinc-800 border border-black dark:border-zinc-600 flex items-center gap-1.5 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-amber-400" />
            <span>Extension</span>
          </Link>
          <Link
            href="/privacy"
            className="px-2.5 py-1.5 hover:bg-black hover:text-white border border-transparent hover:border-black dark:border-zinc-600 transition-colors"
          >
            Privacy
          </Link>
        </nav>

        {/* Right Action Icons & Badges */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <PrivacyBadge />
          <ThemeToggle />

          <button
            onClick={openMenu}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-black text-white font-mono text-xs font-bold border border-black dark:border-zinc-600 hover:bg-zinc-800 transition-colors cursor-pointer"
            title={`Press ${shortcutLabel} to search all tools`}
          >
            <Command className="w-3.5 h-3.5" />
            <span>{shortcutLabel}</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] hover:bg-black hover:text-white transition-colors cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-4 space-y-2 font-mono text-xs font-bold uppercase shadow-lg">
          <Link
            href="/extension"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 bg-black text-white font-bold"
          >
            🌐 Chrome Extension
          </Link>
          <Link
            href="/online-md-editor"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 bg-orange-50 dark:bg-transparent border border-orange-300 text-black dark:text-white font-bold"
          >
            ✨ Studio
          </Link>
          <Link
            href="/privacy"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 border border-zinc-200 dark:border-zinc-700 hover:bg-black hover:text-white font-bold"
          >
            🔒 Privacy
          </Link>
          <Link
            href="/pdf-to-md"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 border border-zinc-200 dark:border-zinc-700 hover:bg-black hover:text-white"
          >
            📄 PDF to Markdown
          </Link>
          <Link
            href="/docx-to-md"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 border border-zinc-200 dark:border-zinc-700 hover:bg-black hover:text-white"
          >
            📘 Word DOCX to Markdown
          </Link>
          <Link
            href="/excel-to-md"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 border border-zinc-200 dark:border-zinc-700 hover:bg-black hover:text-white"
          >
            📊 Excel / CSV to Markdown
          </Link>
          <Link
            href="/json-to-md"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 border border-zinc-200 dark:border-zinc-700 hover:bg-black hover:text-white"
          >
            {"{ }"} JSON / XML to Markdown
          </Link>
          <Link
            href="/md-to-pdf"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 border border-zinc-200 dark:border-zinc-700 hover:bg-black hover:text-white"
          >
            📥 Export Markdown to PDF
          </Link>
          <Link
            href="/md-to-image"
            onClick={() => setMobileMenuOpen(false)}
            className="block p-3 border border-zinc-200 dark:border-zinc-700 hover:bg-black hover:text-white"
          >
            🖼️ Export Markdown to PNG Card
          </Link>

          <div className="pt-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                openMenu();
              }}
              className="w-full py-2.5 bg-black text-white font-bold flex items-center justify-center gap-2 border border-black dark:border-zinc-600"
            >
              <Command className="w-4 h-4" />
              <span>Search Tools ({shortcutLabel})</span>
            </button>
          </div>
        </div>
      )}
    </header>
    </>
  );
}
