"use client";

import React, { useEffect } from "react";
import "./globals.css";

/** Shown when even the page frame fails, so it uses nothing from the rest of the site. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center px-4 bg-[#f8f8f9] text-[#09090b]">
        <title>Something Went Wrong | ILoveMD</title>
        <main role="alert" className="border border-black bg-white p-8 w-full max-w-xl space-y-5 font-mono shadow-[4px_4px_0px_#000000]">
          <h1 className="text-3xl font-bold">Something went wrong.</h1>
          <p className="text-sm font-sans">
            The site stopped working. Try it again.
          </p>
          <div className="flex flex-wrap gap-3 text-xs font-bold uppercase">
            <button onClick={reset} className="px-5 py-3 bg-black text-white border border-black cursor-pointer">Try Again</button>
            {/* A full reload on purpose: the running app is the thing that broke. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="px-5 py-3 border border-black">Home</a>
          </div>
        </main>
      </body>
    </html>
  );
}
