"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommandMenu from "@/components/CommandMenu";
import confetti from "canvas-confetti";
import { Link2, ArrowLeft, Copy, Check, Download, ExternalLink, Sparkles, AlertCircle } from "lucide-react";
import Link from "next/link";
import { convertHtmlToMarkdown } from "@/lib/converters/toMarkdown";

export default function UrlToMdPage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [title, setTitle] = useState("");
  const [copied, setCopied] = useState(false);

  const extractSemanticContent = (htmlContent: string, pageUrl: string) => {
    if (typeof window === "undefined") return null;
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, "text/html");

    const title = doc.querySelector("h1")?.textContent?.trim() || doc.title || "Webpage Document";
    const url = pageUrl;
    const metaDescription = doc.querySelector('meta[name="description"]')?.getAttribute("content") || "";

    const getAuthor = () => {
      if (/(^|\.)wikipedia\.org$/.test(new URL(url).hostname)) return "Contributors to Wikimedia projects";
      const metaAuthor = doc.querySelector('meta[name="author"], meta[property="article:author"]')?.getAttribute("content");
      if (metaAuthor) return metaAuthor.trim();
      const byline = doc.querySelector('.byline, .author, [rel="author"]')?.textContent;
      if (byline) return byline.trim();
      return "Unknown";
    };

    const getDate = () => {
      const metaDate = doc.querySelector('meta[name="date"], meta[property="article:published_time"], meta[name="publish-date"]')?.getAttribute("content");
      if (metaDate) {
        const d = new Date(metaDate);
        if (!isNaN(d.getTime())) {
          return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
        }
      }
      const footerInfo = doc.getElementById("footer-info-lastmod")?.textContent;
      if (footerInfo) {
        const match = footerInfo.match(/on\s+([\w\s,]+)(?:\s+at|\.)/i);
        if (match && match[1]) {
          const d = new Date(match[1]);
          if (!isNaN(d.getTime())) {
            return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
          }
        }
      }
      const now = new Date();
      return `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
    };

    // Resolve relative links and images
    try {
      doc.querySelectorAll("a").forEach(el => {
        const href = el.getAttribute("href");
        if (href && !href.startsWith("http") && !href.startsWith("#") && !href.startsWith("mailto:") && !href.startsWith("tel:")) {
          try {
            el.setAttribute("href", new URL(href, url).href);
          } catch {}
        }
      });
      doc.querySelectorAll("img").forEach(el => {
        const src = el.getAttribute("src");
        if (src && !src.startsWith("http") && !src.startsWith("data:")) {
          try {
            el.setAttribute("src", new URL(src, url).href);
          } catch {}
        }
      });
    } catch {}

    // Find main content container with semantic scoring
    const candidates = Array.from(
      doc.querySelectorAll("article, [role='main'], main, .post-content, .article-content, .entry-content, #content, .content")
    );

    let mainContainer = doc.body;
    if (candidates.length > 0) {
      candidates.sort((a, b) => (b.textContent?.length || 0) - (a.textContent?.length || 0));
      mainContainer = candidates[0] as HTMLElement;
    }

    const clone = mainContainer.cloneNode(true) as HTMLElement;

    // Noisy selectors to strip out
    const noiseSelectors = [
      "script", "style", "noscript", "iframe", "svg", "nav", "footer", "header", "aside",
      ".ad", ".ads", ".advertisement", ".banner", ".popup", ".modal", ".sidebar",
      ".comments", ".comment-list", ".related-posts", ".share-buttons", ".social-share",
      ".cookie-banner", ".newsletter-signup", ".author-bio", ".site-navigation",
      "table.infobox", ".infobox", "table.navbox", ".navbox", ".portal", ".metadata", ".ambox",
      ".hatnote", "div[role='note']", ".noprint", "sup.reference", ".reference",
      ".mw-editsection", ".editsection", ".mediaContainer", ".play-button", ".nowrap"
    ];

    noiseSelectors.forEach((sel) => {
      clone.querySelectorAll(sel).forEach((el) => el.remove());
    });

    const headings: { text: string; level: number }[] = [];
    clone.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((el) => {
      const text = (el.textContent || "").replace(/\[\d+\]/g, "").replace(/\[edit\]/g, "").trim();
      if (text) {
        const level = parseInt(el.tagName.substring(1), 10);
        headings.push({ text, level });
      }
    });

    // Remove empty containers
    clone.querySelectorAll("div, section, span, p").forEach((el) => {
      if (!(el.textContent || "").trim() && el.children.length === 0) {
        el.remove();
      }
    });

    return {
      title,
      url,
      description: metaDescription,
      author: getAuthor(),
      date: getDate(),
      headings,
      html: clone.innerHTML,
      text: clone.textContent || ""
    };
  };

  const generateTOCMap = (hList: any[]) => {
    if (!hList || hList.length === 0) return "";
    let map = "";
    hList.forEach((h: any) => {
      const indent = "  ".repeat(Math.max(0, h.level - 1));
      map += `${indent}- ${h.text}\n`;
    });
    return map;
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError("");
    setMarkdown("");

    try {
      const res = await fetch(`/api/scrape?url=${encodeURIComponent(url.trim())}`);
      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to scrape the webpage");
      }

      const extracted = extractSemanticContent(data.html, data.url);
      if (!extracted) {
        throw new Error("Could not parse the webpage DOM content.");
      }

      setTitle(extracted.title);

      const convertedMd = await convertHtmlToMarkdown(extracted.html);
      const tocMap = generateTOCMap(extracted.headings);

      let finalMd = "";
      finalMd += `**Title:** ${extracted.title}\n\n`;
      finalMd += `**Author:** ${extracted.author || "Unknown"}\n\n`;
      finalMd += `**Date:** ${extracted.date || "Unknown"}\n\n`;
      finalMd += `**Source:** [${extracted.url}](${extracted.url})\n\n`;
      finalMd += `---\n\n`;
      if (tocMap) {
        finalMd += `# Page Structure Map\n\`\`\`text\n${tocMap}\n\`\`\`\n\n---\n\n`;
      }
      finalMd += convertedMd.replace(/\n{3,}/g, "\n\n").trim();

      setMarkdown(finalMd);
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to scrape the URL. Make sure the link is correct and publicly accessible.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!markdown) return;
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!markdown) return;
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8;" });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = `${(title || "webpage").replace(/[^a-zA-Z0-9_\-]/g, "_")}.md`;
    a.click();
    URL.revokeObjectURL(blobUrl);
  };

  const handleOpenInStudio = () => {
    if (!markdown) return;
    try {
      localStorage.setItem("transfer_markdown", markdown);
    } catch {
      setError("This text is too long to hand over to Studio. Download the .md file here, then upload it in Studio.");
      return;
    }
    window.open("/online-md-editor", "_blank");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f9] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5]">
      <Navbar onOpenCommandMenu={() => setCommandMenuOpen(true)} />
      <CommandMenu isOpen={commandMenuOpen} onClose={() => setCommandMenuOpen(false)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <Link href="/#tools-grid" className="inline-flex items-center gap-2 font-mono text-xs font-bold text-black dark:text-white hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>

        {/* Header Banner */}
        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 sm:p-10 space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-3 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="font-bold text-black dark:text-white">— TOOL #14: WEB SCRAPER</span>
            <span className="bg-black text-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">URL to MD</span>
          </div>
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              Webpage URL <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">to Markdown.</span>
            </h1>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              The server of this site fetches the page you name, because a browser can&apos;t read another site for you. Menus, comments, pictures drawn in code and trackers are taken out.
            </p>
          </div>
        </div>

        {/* Input Form */}
        <section className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 sm:p-8 space-y-4 font-mono text-xs">
          <form onSubmit={handleConvert} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="page-url" className="block font-bold uppercase text-black dark:text-white">Enter Webpage URL:</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="page-url"
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://en.wikipedia.org/wiki/Markdown"
                  className="flex-1 p-3 bg-zinc-50 dark:bg-zinc-900 border border-black dark:border-zinc-600 focus:outline-none text-black dark:text-white font-bold font-mono text-xs sm:text-sm"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-black hover:bg-zinc-800 text-white font-bold uppercase border border-black dark:border-zinc-600 transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Link2 className="w-4 h-4" />
                  <span>{loading ? "Scraping & Converting..." : "Convert URL"}</span>
                </button>
              </div>
            </div>
          </form>

          {error && (
            <div className="p-4 bg-red-50 border border-red-500 text-red-900 flex items-start gap-2.5 font-sans text-sm">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Result Editor */}
        {markdown && (
          <section className="space-y-4 font-mono text-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black dark:border-zinc-600 pb-2">
              <div className="flex items-center gap-2 font-bold uppercase text-black dark:text-white">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Extracted Webpage Markdown</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Copied!" : "Copy"}</span>
                </button>
                <button
                  onClick={handleDownload}
                  className="px-3 py-1.5 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .MD</span>
                </button>
                <button
                  onClick={handleOpenInStudio}
                  className="px-3 py-1.5 bg-black text-white font-bold border border-black dark:border-zinc-600 hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in RAG Studio</span>
                </button>
              </div>
            </div>

            <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] overflow-hidden">
              <textarea
                aria-label="Markdown of the page"
                value={markdown}
                readOnly
                className="w-full p-6 font-mono text-xs sm:text-sm text-zinc-800 dark:text-zinc-300 leading-relaxed min-h-[400px] focus:outline-none"
              />
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
