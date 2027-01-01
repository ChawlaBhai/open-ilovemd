"use client";

import React, { useState, useRef } from "react";
import { Upload, FileText, FileSpreadsheet, FileCode, Image as ImageIcon, X, AlertCircle, CheckCircle, ArrowRight } from "lucide-react";
import { fits } from "@/lib/files";

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  acceptFormats?: string;
  isMultiple?: boolean;
  title?: string;
  subtitle?: string;
}

export default function FileDropzone({
  onFilesSelected,
  acceptFormats = ".pdf,.docx,.doc,.xlsx,.xls,.csv,.json,.xml,.html,.htm,.png,.jpg,.jpeg,.webp,.txt,.md",
  isMultiple = true,
  title = "Drag & Drop Files to Convert to Markdown",
  subtitle = "Supports PDF, DOCX, XLSX, CSV, JSON, XML, HTML, Images & Text",
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const validateAndProcessFiles = (files: FileList | File[]) => {
    setErrorMsg(null);
    const fileArray = Array.from(files);

    if (fileArray.length === 0) return;

    const MAX_SIZE = 50 * 1024 * 1024;
    const oversized = fileArray.find(f => f.size > MAX_SIZE);

    if (oversized) {
      setErrorMsg(`File "${oversized.name}" is bigger than 50 MB, the most this page can take.`);
      return;
    }

    const strangers = fileArray.filter((f) => !fits(f.name, acceptFormats));
    if (strangers.length) {
      const takes = acceptFormats.replace(/\./g, "").split(",").map((x) => x.trim().toUpperCase()).join(", ");
      setErrorMsg(`"${strangers[0].name}" doesn't fit here. This tool takes ${takes}.`);
      return;
    }

    const finalFiles = isMultiple ? fileArray : [fileArray[0]];
    setSelectedFiles(finalFiles);
    onFilesSelected(finalFiles);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      validateAndProcessFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      validateAndProcessFiles(e.target.files);
      // so the same file can be picked again after it was repaired
      e.target.value = "";
    }
  };

  const removeFile = (index: number) => {
    const updated = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(updated);
    if (updated.length > 0) {
      onFilesSelected(updated);
    }
  };

  const getFormatIcon = (filename: string) => {
    const ext = filename.split(".").pop()?.toLowerCase();
    if (ext === "pdf") return <FileText className="w-5 h-5 text-red-600" />;
    if (ext === "docx" || ext === "doc") return <FileText className="w-5 h-5 text-blue-600" />;
    if (ext === "xlsx" || ext === "csv") return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
    if (ext === "json" || ext === "xml" || ext === "html") return <FileCode className="w-5 h-5 text-amber-600" />;
    if (["png", "jpg", "jpeg", "webp"].includes(ext || "")) return <ImageIcon className="w-5 h-5 text-purple-600" />;
    return <FileText className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />;
  };

  return (
    <div className="w-full space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept={acceptFormats}
        multiple={isMultiple}
        onChange={handleFileChange}
        aria-label={title}
        className="hidden"
      />
      <button
        type="button"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`block w-full border-2 border-black dark:border-zinc-600 p-8 md:p-12 text-center transition-all cursor-pointer bg-white dark:bg-[#121215] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-amber-500 ${
          isDragging ? "bg-zinc-100 dark:bg-zinc-800 scale-[1.005]" : "hover:bg-zinc-50 dark:hover:bg-zinc-900 dark:bg-zinc-900"
        }`}
      >
        <span className="flex flex-col items-center justify-center space-y-3">
          <span className="w-12 h-12 bg-black text-white flex items-center justify-center border border-black dark:border-zinc-600">
            <Upload className="w-6 h-6" />
          </span>

          <span className="block space-y-1">
            <span className="block text-base sm:text-lg font-bold font-mono uppercase tracking-tight text-black dark:text-white">
              {title}
            </span>
            <span className="block text-xs text-zinc-600 dark:text-zinc-400 font-mono">
              {subtitle}
            </span>
          </span>

          <span className="block pt-2">
            <span className="inline-flex items-center gap-2 px-5 py-2 bg-black text-white font-mono text-xs font-bold uppercase border border-black dark:border-zinc-600 hover:bg-zinc-800 transition-colors">
              <span>Select Document</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </span>
        </span>
      </button>

      {errorMsg && (
        <div role="alert" className="p-3 bg-red-50 border border-red-500 text-red-700 font-mono text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-4 space-y-3">
          <div className="flex items-center justify-between font-mono text-xs border-b border-black dark:border-zinc-600 pb-2 font-bold uppercase text-black dark:text-white">
            <span>Selected Files ({selectedFiles.length})</span>
            <span className="text-emerald-700 flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Ready for conversion
            </span>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {selectedFiles.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 text-xs font-mono text-black dark:text-white"
              >
                <div className="flex items-center gap-3 truncate pr-2">
                  {getFormatIcon(file.name)}
                  <div className="truncate">
                    <div className="font-bold truncate text-black dark:text-white">{file.name}</div>
                    <div className="text-[10px] text-zinc-500">{(file.size / 1024).toFixed(1)} KB</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(idx);
                  }}
                  aria-label={`Remove ${file.name}`}
                  className="p-1 hover:bg-red-600 hover:text-white transition-colors border border-transparent hover:border-black dark:border-zinc-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
