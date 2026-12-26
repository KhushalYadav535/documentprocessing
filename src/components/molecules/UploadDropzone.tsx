"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileUp, ScanSearch } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/atoms/Button";
import { cn } from "@/lib/utils";

export interface UploadDropzoneProps {
  onFileSelected: (fileName: string, fileSizeLabel: string, file: File) => void;
  disabled?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function UploadDropzone({ onFileSelected, disabled }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    onFileSelected(file.name, formatFileSize(file.size || 320 * 1024), file);
  };

  return (
    <motion.div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
      whileHover={disabled ? undefined : { y: -2 }}
      className={cn(
        "group relative rounded-[var(--sd-radius-card)] border-2 border-dashed p-8 sm:p-12 text-center transition-all duration-200 bg-surface overflow-hidden",
        dragging
          ? "border-accent bg-accent-tint/50 shadow-[var(--sd-shadow-card-hover)]"
          : "border-border-strong hover:border-accent/60 shadow-[var(--sd-shadow-card)]"
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent-tint/35 via-transparent to-cyan-tint/30 opacity-70"
      />

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.json"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="relative z-10">
        <div className="relative mx-auto h-16 w-16 flex items-center justify-center">
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-0 rounded-2xl border border-accent-tint-border transition-transform duration-300",
              dragging ? "scale-125 bg-accent-tint/70" : "group-hover:scale-110 bg-accent-tint/50"
            )}
          />
          <span className="relative h-14 w-14 rounded-2xl bg-surface border border-accent-tint-border flex items-center justify-center text-accent shadow-xs">
            <UploadCloud className="h-7 w-7" />
          </span>
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent-tint border border-accent-tint-border px-3 py-0.5 text-[11px] font-mono font-medium text-accent-hover">
          <ScanSearch className="h-3.5 w-3.5" />
          Real Browser PDF &amp; OCR Scanner Active
        </div>

        <h3 className="mt-3 text-lg sm:text-xl font-semibold text-ink">
          Drop any real PDF, JPG, PNG, or TXT document
        </h3>
        <p className="mt-1.5 text-sm text-muted max-w-lg mx-auto leading-relaxed">
          Your file is parsed locally in your browser — we extract real invoice numbers, GSTINs, PANs, dates, line items, and totals directly from your document without uploading to any server.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="primary"
            size="md"
            magnetic
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            leftIcon={<FileUp className="h-4 w-4" />}
          >
            Choose PDF or Image to Scan
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {["Real PDF Text + Preview", "Browser OCR (JPG/PNG)", "GSTIN & PAN Regex", "Zero Server Upload"].map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-border bg-surface/90 px-2.5 py-0.5 text-[11px] font-medium text-muted"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
