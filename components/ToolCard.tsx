"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

interface ToolCardProps {
  index: string; // "01", "02", etc.
  title: string;
  description: string;
  href: string;
  badgeText: string;
  icon?: React.ReactNode;
  isPopular?: boolean;
}

export default function ToolCard({
  index,
  title,
  description,
  href,
  badgeText,
  icon,
  isPopular = false,
}: ToolCardProps) {
  return (
    <Link
      href={href}
      className="group relative bg-white dark:bg-[#121215] border border-black dark:border-zinc-600 p-6 flex flex-col justify-between hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all duration-150"
    >
      <div>
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-black dark:border-zinc-600 pb-3 mb-4">
          <span className="font-mono text-xs font-bold text-black dark:text-white">
            {index}
          </span>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase font-bold">
            {isPopular && (
              <span className="bg-black text-white px-1.5 py-0.5">
                POPULAR
              </span>
            )}
            <span className="border border-black dark:border-zinc-600 px-2 py-0.5 text-black dark:text-white">
              {badgeText}
            </span>
          </div>
        </div>

        {/* Title */}
        <div className="flex items-start gap-2.5 mb-2">
          {icon && <div className="p-1.5 bg-black text-white shrink-0 mt-0.5">{icon}</div>}
          <h3 className="font-mono font-bold text-base text-black dark:text-white group-hover:underline tracking-tight">
            {title}
          </h3>
        </div>

        {/* Description */}
        <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed mb-6">
          {description}
        </p>
      </div>

      {/* Bottom Footer */}
      <div className="pt-3 border-t border-black dark:border-zinc-600 flex items-center justify-between font-mono text-xs font-bold text-black dark:text-white">
        <span>Use Tool</span>
        <div className="p-1 border border-black dark:border-zinc-600 group-hover:bg-black group-hover:text-white transition-colors">
          <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </div>
      </div>
    </Link>
  );
}
