import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AlertTriangle, Home, FileCode, Sparkles } from "lucide-react";
import Link from "next/link";
import { constructMetadata } from "@/lib/seo";

export const metadata = constructMetadata({
  title: "Page Not Found (404) | ILoveMD",
  description: "This address doesn't exist. Go to the home page, the Studio or one of the converters.",
  noIndex: true,
});

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f9] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5]">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-16 flex flex-col justify-center items-center">
        {/* Brutalist Warning Card */}
        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-8 sm:p-12 w-full space-y-6 font-mono shadow-[4px_4px_0px_#000000]">
          <div className="flex items-center gap-2 border-b border-black dark:border-zinc-600 pb-3 text-xs text-red-600 font-bold uppercase">
            <AlertTriangle className="w-5 h-5" />
            <span>404</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black dark:text-white leading-tight">
              Page <span className="font-serif-editorial italic font-normal underline underline-offset-4">not found.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
              This address does not exist. Try one of these.
            </p>
          </div>

          {/* Quick Route List */}
          <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-700">
            <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              — GO TO
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
              <Link
                href="/"
                className="p-3 border border-black dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-900 hover:bg-black hover:text-white flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <Home className="w-4 h-4" />
                  <span>Home</span>
                </span>
                <span>↗</span>
              </Link>

              <Link
                href="/online-md-editor"
                className="p-3 border border-black dark:border-zinc-600 bg-amber-50 dark:bg-transparent text-black dark:text-white hover:bg-black hover:text-white flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>Studio</span>
                </span>
                <span>↗</span>
              </Link>

              <Link
                href="/pdf-to-md"
                className="p-3 border border-black dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-900 hover:bg-black hover:text-white flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <FileCode className="w-4 h-4" />
                  <span>PDF to MD</span>
                </span>
                <span>↗</span>
              </Link>

              <Link
                href="/docx-to-md"
                className="p-3 border border-black dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-900 hover:bg-black hover:text-white flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <FileCode className="w-4 h-4" />
                  <span>DOCX to MD</span>
                </span>
                <span>↗</span>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
