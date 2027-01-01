"use client";

import React, { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const hasDarkClass = document.documentElement.classList.contains("dark");
    setIsDark(hasDarkClass);
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);

    if (nextDark) {
      document.documentElement.classList.add("dark");
      try {
        localStorage.setItem("ilovemd_theme", "dark");
      } catch {}
    } else {
      document.documentElement.classList.remove("dark");
      try {
        localStorage.setItem("ilovemd_theme", "light");
      } catch {}
    }
  };

  if (!mounted) {
    return <div className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center ${className}`} />;
  }

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`p-1 transition-colors cursor-pointer select-none rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center justify-center ${className}`}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label="Toggle theme"
    >
      {isDark ? (
        <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 fill-amber-500/20" />
      ) : (
        <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-800 fill-zinc-800/20" />
      )}
    </button>
  );
}
