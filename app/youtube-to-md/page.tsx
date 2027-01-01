"use client";

import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CommandMenu from "@/components/CommandMenu";
import confetti from "canvas-confetti";
import { Video, ArrowLeft, Copy, Check, Download, ExternalLink, Sparkles, AlertCircle } from "lucide-react";
import Link from "next/link";
import { fits } from "@/lib/files";
import { readTranscript, transcriptMarkdown, videoId } from "@/lib/transcript";

export default function YoutubeToMdPage() {
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [title, setTitle] = useState("");
  const [copied, setCopied] = useState(false);

  // The browser extension brings the link of the video that is open.
  useEffect(() => {
    const given = new URLSearchParams(window.location.search).get("url");
    if (given && videoId(given)) setUrl(given);
  }, []);

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMarkdown("");
    const lines = readTranscript(transcript);
    if (!lines.length) {
      setError("Paste the transcript first, or choose a subtitle file. The three steps above show where it is.");
      return;
    }
    setLoading(true);
    let about = { title: "YouTube Transcript", author: "", url: url.trim() };
    if (url.trim()) {
      try {
        const res = await fetch(`/api/youtube?url=${encodeURIComponent(url.trim())}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error);
          setLoading(false);
          return;
        }
        about = { ...about, title: data.title || about.title, author: data.author || "" };
      } catch {
        // Without internet the transcript still converts, only the title is missing.
      }
    }
    setTitle(about.title);
    setMarkdown(transcriptMarkdown(lines, about));
    setLoading(false);
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!fits(file.name, ".srt,.vtt,.txt")) {
      setError(`"${file.name}" isn't a subtitle file. Choose a .srt, .vtt or .txt file.`);
      return;
    }
    setError("");
    setTranscript(await file.text());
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
    a.download = `${(title || "youtube_transcript").replace(/[\\/:*?"<>|\s]+/g, "_")}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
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
            <span className="font-bold text-black dark:text-white">— TOOL #13: MEDIA PARSER</span>
            <span className="bg-[#f00] text-white px-2 py-0.5 text-[10px] font-bold uppercase">YouTube to MD</span>
          </div>
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black dark:text-white font-mono">
              YouTube Video <span className="font-serif-editorial italic font-normal text-black dark:text-white underline underline-offset-4">to Markdown.</span>
            </h1>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 font-sans max-w-3xl leading-relaxed">
              YouTube shows its transcript to you, not to other websites. So you copy it, and we turn it into clean Markdown with the title, the channel and a heading for every minute.
            </p>
          </div>
        </div>

        {/* Input Form */}
        <section className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 sm:p-8 space-y-4 font-mono text-xs">
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-sans text-sm text-zinc-800 dark:text-zinc-200">
            {[
              ["1", "Open the video on a computer. Under it, open the description and press “Show transcript”."],
              ["2", "Click inside the transcript, select all of it from the first line to the last, and copy."],
              ["3", "Paste it below. Leave the times in: they become the headings."],
            ].map(([n, t]) => (
              <li key={n} className="border border-black dark:border-zinc-600 p-3 flex gap-2.5">
                <span className="font-mono font-bold bg-black text-white w-6 h-6 flex items-center justify-center shrink-0">{n}</span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
          <form onSubmit={handleConvert} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="yt-text" className="block font-bold uppercase text-black dark:text-white">Transcript:</label>
              <textarea
                id="yt-text"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder={"0:00\nWelcome back to the channel\n0:04\nToday we are looking at..."}
                className="w-full p-3 min-h-[180px] bg-zinc-50 dark:bg-zinc-900 border border-black dark:border-zinc-600 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-black dark:text-white font-mono text-sm"
              />
              <label className="inline-flex items-center gap-2 py-2 underline underline-offset-4 font-bold cursor-pointer text-black dark:text-white">
                <input type="file" accept=".srt,.vtt,.txt" onChange={handleFile} className="sr-only" />
                <span>Or choose a subtitle file (.srt, .vtt)</span>
              </label>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="yt-url" className="block font-bold uppercase text-black dark:text-white">Video link, for the title and channel (you can skip it):</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="yt-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1 min-w-0 p-3 bg-zinc-50 dark:bg-zinc-900 border border-black dark:border-zinc-600 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-black dark:text-white font-bold font-mono text-sm"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold uppercase border border-black dark:border-zinc-600 transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Video className="w-4 h-4" />
                  <span>{loading ? "Making it..." : "Make Markdown"}</span>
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
                <span>Extracted Transcript Markdown</span>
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
                aria-label="Markdown of the transcript"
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
