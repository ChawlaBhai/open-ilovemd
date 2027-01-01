import React from "react";
import { AlertCircle } from "lucide-react";

/** Says what went wrong with the file, in the person's words. */
export default function ProblemNote({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div role="alert" className="p-4 bg-red-50 dark:bg-red-950/40 border-2 border-red-600 text-red-900 dark:text-red-100 flex items-start gap-2.5 font-sans text-sm">
      <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
      <span>{text}</span>
    </div>
  );
}
