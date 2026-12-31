"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileUp } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/atoms/Button";
import { cn } from "@/lib/utils";

export interface UploadDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function UploadDropzone({ onFilesSelected, disabled }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onFilesSelected(Array.from(fileList));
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
        "group relative rounded-[var(--sd-radius-card)] border border-dashed p-8 sm:p-11 text-center transition-all duration-200 bg-surface",
        dragging
          ? "border-accent bg-accent-tint/35 shadow-[var(--sd-shadow-card-hover)]"
          : "border-border-strong hover:border-ink/45 shadow-[var(--sd-shadow-card)]"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.jpg,.jpeg,.png,.webp,.bmp,.docx,.xlsx,.xls,.ods,.eml,.html,.htm,.txt,.csv,.json,.md"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="mx-auto h-12 w-12 rounded-[12px] bg-surface-subtle border border-border flex items-center justify-center text-ink">
        <UploadCloud className="h-6 w-6" />
      </div>

      <p className="mt-4 text-[11px] font-mono uppercase tracking-[0.16em] text-muted">
        Universal Browser Ingestion · Single or Batch
      </p>
      <h3 className="mt-1.5 text-lg sm:text-xl font-semibold text-ink tracking-tight">
        Drop any PDF, Word, Excel, Email, or Image file
      </h3>
      <p className="mt-1.5 text-sm text-muted max-w-xl mx-auto leading-relaxed">
        Drop a single document or an entire batch at once. Everything runs locally in your browser — supporting{" "}
        <span className="font-mono text-xs text-ink-secondary">
          .pdf, .docx, .xlsx, .csv, .eml, .jpg, .png, .txt
        </span>
        .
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
          Choose File(s) to Scan
        </Button>
      </div>
    </motion.div>
  );
}
