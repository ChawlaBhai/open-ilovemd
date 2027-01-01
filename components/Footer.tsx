"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-black dark:border-zinc-600 bg-white dark:bg-[#121215]">
      {/* 4 Column Editorial Grid */}
      <div className="max-w-7xl mx-auto divide-y sm:divide-y-0 sm:divide-x divide-black grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 font-mono text-xs">
        {/* Col 1 */}
        <div className="p-4 sm:p-6 space-y-4">
          <Logo size="md" />
          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
            Turns documents into clean Markdown, in your browser. Your files are not uploaded.
          </p>

        </div>

        {/* Col 2 */}
        <div className="p-4 sm:p-6 space-y-3">
          <div className="font-bold text-zinc-400 uppercase tracking-wider text-[11px]">
            — 01 CONVERT TO MD
          </div>
          <ul className="space-y-2">
            <li>
              <Link href="/pdf-to-md" className="hover:underline flex items-center justify-between group">
                <span>PDF to Markdown</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/docx-to-md" className="hover:underline flex items-center justify-between group">
                <span>Word DOCX to Markdown</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/excel-to-md" className="hover:underline flex items-center justify-between group">
                <span>Excel / CSV to Markdown</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/json-to-md" className="hover:underline flex items-center justify-between group">
                <span>JSON / XML to Markdown</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/image-to-md" className="hover:underline flex items-center justify-between group">
                <span>Image to Markdown</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/html-to-md" className="hover:underline flex items-center justify-between group">
                <span>HTML to Markdown</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 3 */}
        <div className="p-4 sm:p-6 space-y-3">
          <div className="font-bold text-zinc-400 uppercase tracking-wider text-[11px]">
            — 02 CONVERT FROM MD
          </div>
          <ul className="space-y-2">
            <li>
              <Link href="/md-to-pdf" className="hover:underline flex items-center justify-between group">
                <span>Markdown to PDF</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/md-to-docx" className="hover:underline flex items-center justify-between group">
                <span>Markdown to Word</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/md-to-image" className="hover:underline flex items-center justify-between group">
                <span>Markdown to Image</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 4 */}
        <div className="p-4 sm:p-6 space-y-3">
          <div className="font-bold text-zinc-400 uppercase tracking-wider text-[11px]">
            — 03 MORE
          </div>
          <ul className="space-y-2">
            <li>
              <Link href="/online-md-editor" className="hover:underline flex items-center justify-between group">
                <span>Studio</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/batch" className="hover:underline flex items-center justify-between group">
                <span>Batch</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/url-to-md" className="hover:underline flex items-center justify-between group">
                <span>Web Page to Markdown</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/youtube-to-md" className="hover:underline flex items-center justify-between group">
                <span>YouTube to Markdown</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/extension" className="hover:underline flex items-center justify-between group">
                <span>Chrome Extension</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:underline flex items-center justify-between group">
                <span>Privacy</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
