"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16 bg-[#f8f8f9] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5]">
      <title>Something Went Wrong | ILoveMD</title>
      <div role="alert" className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-8 sm:p-12 w-full max-w-2xl space-y-6 font-mono shadow-[4px_4px_0px_#000000]">
        <div className="flex items-center gap-2 border-b border-black dark:border-zinc-600 pb-3 text-xs text-red-600 dark:text-red-400 font-bold uppercase">
          <AlertTriangle className="w-5 h-5" />
          <span>Error</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          Something <span className="font-serif-editorial italic font-normal underline underline-offset-4">Went Wrong.</span>
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
          This page stopped working. Try it again. Documents saved in Studio are still in this browser.
        </p>
        <div className="flex flex-wrap gap-3 text-xs font-bold uppercase">
          <button onClick={reset} className="px-5 py-3 bg-black text-white border border-black dark:border-zinc-600 hover:bg-zinc-800 flex items-center gap-2 cursor-pointer">
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
          <Link href="/" className="px-5 py-3 border border-black dark:border-zinc-600 hover:bg-black hover:text-white flex items-center gap-2">
            <Home className="w-4 h-4" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
