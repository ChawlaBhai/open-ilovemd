"use client";

import React from "react";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export default function Logo({ className = "", size = "md" }: LogoProps) {
  const sizeClasses = {
    sm: "px-1.5 py-0.5 text-xs gap-1",
    md: "px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-sm sm:text-lg gap-1 sm:gap-1.5",
    lg: "px-3.5 py-1.5 sm:px-5 sm:py-2.5 text-xl sm:text-3xl gap-1.5 sm:gap-2",
  };

  return (
    <div
      className={`inline-flex items-center bg-black text-white font-mono font-black tracking-tight border border-black dark:border-zinc-500 shadow-[2px_2px_0px_#000000] hover:bg-zinc-900 dark:hover:bg-zinc-800 transition-colors cursor-pointer select-none ${sizeClasses[size]} ${className}`}
    >
      <span className="font-sans font-extrabold text-white">I</span>
      
      <svg
        className={size === "sm" ? "w-3.5 h-3.5" : size === "lg" ? "w-6 h-6 sm:w-7 sm:h-7" : "w-4 h-4 sm:w-5 sm:h-5"}
        viewBox="0 0 16 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        shapeRendering="crispEdges"
      >
        <rect x="2" y="1" width="4" height="2" fill="#E4E4E7" />
        <rect x="10" y="1" width="4" height="2" fill="#E4E4E7" />
        
        <rect x="1" y="3" width="6" height="2" fill="#E4E4E7" />
        <rect x="9" y="3" width="6" height="2" fill="#E4E4E7" />

        <rect x="1" y="5" width="14" height="2" fill="#E4E4E7" />
        <rect x="2" y="7" width="12" height="2" fill="#D4D4D8" />
        <rect x="4" y="9" width="8" height="2" fill="#A1A1AA" />
        <rect x="6" y="11" width="4" height="2" fill="#71717A" />
        <rect x="7" y="13" width="2" height="1" fill="#3F3F46" />

        <rect x="3" y="2" width="2" height="1" fill="#FFFFFF" />
        <rect x="11" y="2" width="2" height="1" fill="#FFFFFF" />
        <rect x="2" y="4" width="4" height="2" fill="#FFFFFF" />
        <rect x="10" y="4" width="4" height="2" fill="#FFFFFF" />
        <rect x="2" y="6" width="12" height="1" fill="#FFFFFF" />

        <rect x="3" y="4" width="2" height="2" fill="#FFFFFF" />
        <rect x="2" y="4" width="1" height="2" fill="#A1A1AA" />
        <rect x="3" y="6" width="2" height="1" fill="#71717A" />
      </svg>

      <span className="font-sans font-black text-white">MD</span>
    </div>
  );
}
