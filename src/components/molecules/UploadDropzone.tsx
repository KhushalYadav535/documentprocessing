"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileUp } from "lucide-react";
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
        "group relative rounded-[var(--sd-radius-card)] border border-dashed p-8 sm:p-12 text-center transition-all duration-200 bg-surface",
        dragging
          ? "border-accent bg-accent-tint/35 shadow-[var(--sd-shadow-card-hover)]"
          : "border-border-strong hover:border-ink/45 shadow-[var(--sd-shadow-card)]"
      )}
    >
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

      <div className="mx-auto h-12 w-12 rounded-[12px] bg-surface-subtle border border-border flex items-center justify-center text-ink">
        <UploadCloud className="h-6 w-6" />
      </div>

      <p className="mt-4 text-[11px] font-mono uppercase tracking-[0.16em] text-muted">
        Local Browser PDF &amp; OCR Scanner
      </p>
      <h3 className="mt-1.5 text-lg sm:text-xl font-semibold text-ink tracking-tight">
        Drop any real PDF, JPG, PNG, or TXT document
      </h3>
      <p className="mt-1.5 text-sm text-muted max-w-lg mx-auto leading-relaxed">
        Files are scanned locally in your browser — extracting invoice numbers, GSTINs, PANs, dates, line items, and totals without transmitting files to any server.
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
    </motion.div>
  );
}
