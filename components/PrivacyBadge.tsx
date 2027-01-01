"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Lock, HardDrive, CheckCircle2, X } from "lucide-react";

export default function PrivacyBadge() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 text-xs font-mono font-bold text-black dark:text-white hover:bg-black hover:text-white transition-colors cursor-pointer"
        title="What happens to your files"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        <span className="hidden sm:inline">Files stay in your browser</span>
        <span className="sm:hidden">Private</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121215] border-2 border-black dark:border-zinc-600 w-full max-w-lg shadow-[4px_4px_0px_#000000] p-6 relative text-black dark:text-white font-sans">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-1 hover:bg-black hover:text-white border border-black dark:border-zinc-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b-2 border-black dark:border-zinc-600 pb-3 mb-4 font-mono">
              <Lock className="w-6 h-6 text-black dark:text-white" />
              <div>
                <h3 className="font-bold text-lg uppercase tracking-tight text-black dark:text-white">Your files</h3>
                <p className="text-xs text-zinc-500 font-mono">Read here, not uploaded</p>
              </div>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3 p-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300">
                <HardDrive className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs uppercase font-mono mb-1 text-black dark:text-white">In-Browser Local Processing</h4>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300">
                    Your files (PDF, DOCX, XLSX, JSON, CSV, HTML, Images) are parsed directly inside your browser. File contents are <strong>never uploaded</strong> to a server.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs uppercase font-mono mb-1 text-black dark:text-white">No Copies on a Server</h4>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300">
                    A converted file is gone when you close the tab. Studio documents stay in this browser until you close their tab in Studio or clear your browser data.
                  </p>
                </div>
              </div>

            </div>

            <div className="mt-6 pt-4 border-t border-zinc-300 flex justify-between items-center text-xs font-mono text-zinc-500">
              <Link href="/privacy" className="underline">How to check this</Link>
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-black text-white font-bold uppercase hover:bg-zinc-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
