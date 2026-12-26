"use client";

import React, { useState } from "react";
import { Check, Copy, Code2, FileText } from "lucide-react";
import { DocumentRecord } from "@/lib/types";
import { Button } from "@/components/atoms/Button";
import { cn } from "@/lib/utils";

export interface JsonPanelProps {
  document: DocumentRecord;
  onCopySuccess?: () => void;
}

export function JsonPanel({ document, onCopySuccess }: JsonPanelProps) {
  const [mode, setMode] = useState<"json" | "ocr">("json");
  const [copied, setCopied] = useState(false);

  const structuredPayload = {
    documentId: document.id,
    documentType: document.type,
    fileName: document.fileName,
    status: document.status,
    confidence: document.confidence,
    processingSeconds: document.processingSeconds,
    extractedFields: Object.fromEntries(
      document.fields.map((f) => [
        f.key,
        { value: f.value, confidence: f.confidence, edited: Boolean(f.edited) },
      ])
    ),
    ...(document.lineItems ? { lineItems: document.lineItems } : {}),
    ...(document.transactions ? { transactions: document.transactions } : {}),
    validations: document.validations.map((v) => ({
      rule: v.label,
      passed: v.passed,
      note: v.note,
    })),
  };

  const jsonString = JSON.stringify(structuredPayload, null, 2);
  const textToCopy = mode === "json" ? jsonString : document.rawText;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      onCopySuccess?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 shadow-[var(--sd-shadow-card)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-[10px] border border-border bg-surface-subtle p-0.5">
          <button
            type="button"
            onClick={() => setMode("json")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-medium cursor-pointer transition-colors",
              mode === "json"
                ? "bg-surface text-ink shadow-xs border border-border"
                : "text-muted hover:text-ink"
            )}
          >
            <Code2 className="h-3.5 w-3.5" />
            Extracted JSON
          </button>
          <button
            type="button"
            onClick={() => setMode("ocr")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-medium cursor-pointer transition-colors",
              mode === "ocr"
                ? "bg-surface text-ink shadow-xs border border-border"
                : "text-muted hover:text-ink"
            )}
          >
            <FileText className="h-3.5 w-3.5" />
            Raw OCR Text
          </button>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleCopy}
          leftIcon={
            copied ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )
          }
        >
          {copied ? "Copied" : mode === "json" ? "Copy JSON" : "Copy Text"}
        </Button>
      </div>

      {/* PRD §9.4 explicitly permits dark code block inside light UI */}
      <pre className="rounded-[14px] bg-code-bg text-code-ink p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-[440px]">
        <code>{textToCopy}</code>
      </pre>
    </div>
  );
}
