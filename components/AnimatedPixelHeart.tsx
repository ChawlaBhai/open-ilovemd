"use client";

import React from "react";

interface AnimatedPixelHeartProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  label?: string;
}

export default function AnimatedPixelHeart({
  size = "md",
  className = "",
  label,
}: AnimatedPixelHeartProps) {
  const sizePixels = {
    sm: "w-6 h-6",
    md: "w-10 h-10",
    lg: "w-16 h-16",
    xl: "w-24 h-24",
  };

  return (
    <div className={`inline-flex flex-col items-center justify-center gap-2 select-none font-mono ${className}`}>
      <div className={`relative ${sizePixels[size]}`}>
        <svg
          className="w-full h-full"
          viewBox="0 0 16 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          shapeRendering="crispEdges"
        >
          <defs>
            <clipPath id="heartOutlineClip">
              {/* Pixel Heart Mask */}
              <rect x="2" y="1" width="4" height="2" />
              <rect x="10" y="1" width="4" height="2" />
              <rect x="1" y="3" width="6" height="2" />
              <rect x="9" y="3" width="6" height="2" />
              <rect x="1" y="5" width="14" height="2" />
              <rect x="2" y="7" width="12" height="2" />
              <rect x="4" y="9" width="8" height="2" />
              <rect x="6" y="11" width="4" height="2" />
              <rect x="7" y="13" width="2" height="1" />
            </clipPath>
          </defs>

          {/* Background Empty Outline (Zinc 800/300) */}
          <g clipPath="url(#heartOutlineClip)">
            <rect x="0" y="0" width="16" height="14" fill="#27272A" opacity="0.25" />
          </g>

          {/* Animated Fill Level (Bottom to Top rising height) */}
          <g clipPath="url(#heartOutlineClip)">
            <rect
              x="0"
              y="0"
              width="16"
              height="14"
              fill="#E4E4E7"
              className="animate-pixel-heart-fill origin-bottom"
            />
          </g>

          {/* Crisp Monochrome Pixel Outline Border Overlay */}
          <rect x="2" y="1" width="4" height="1" fill="#000000" />
          <rect x="10" y="1" width="4" height="1" fill="#000000" />
          <rect x="1" y="3" width="1" height="2" fill="#000000" />
          <rect x="14" y="3" width="1" height="4" fill="#000000" />
          <rect x="2" y="7" width="1" height="2" fill="#000000" />
          <rect x="13" y="7" width="1" height="2" fill="#000000" />
          <rect x="4" y="9" width="1" height="2" fill="#000000" />
          <rect x="11" y="9" width="1" height="2" fill="#000000" />
          <rect x="6" y="11" width="1" height="2" fill="#000000" />
          <rect x="9" y="11" width="1" height="2" fill="#000000" />
          <rect x="7" y="13" width="2" height="1" fill="#000000" />
        </svg>
      </div>

      {label && (
        <span className="text-xs font-bold text-black dark:text-white uppercase tracking-tight animate-pulse">
          {label}
        </span>
      )}
    </div>
  );
}
