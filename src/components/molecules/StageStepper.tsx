"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, ScanLine } from "lucide-react";
import { ProgressBar } from "@/components/atoms/ProgressBar";
import { Spinner } from "@/components/atoms/Spinner";
import { cn } from "@/lib/utils";

export interface StageStep {
  id: string;
  label: string;
  detail: string;
}

export const PROCESSING_STAGES: StageStep[] = [
  { id: "upload", label: "Uploading document", detail: "Encrypting stream & pre-processing page orientation" },
  { id: "ocr", label: "Optical Character Recognition", detail: "Reading printed & stamped text layers at 300 DPI" },
  { id: "classify", label: "Document classification", detail: "Matching structural layout to Indian enterprise schemas" },
  { id: "extract", label: "Key-value & line-item extraction", detail: "Computing field-level confidence scores" },
  { id: "validate", label: "GSTIN, totals & duplicate validation", detail: "Running deterministic business & compliance checks" },
];

export interface StageStepperProps {
  currentStageIndex: number; // 0 .. PROCESSING_STAGES.length
  fileName: string;
}

export function StageStepper({ currentStageIndex, fileName }: StageStepperProps) {
  const pct = Math.min(
    100,
    Math.round(((currentStageIndex + 0.5) / PROCESSING_STAGES.length) * 100)
  );

  return (
    <div className="rounded-[var(--sd-radius-card)] border border-border bg-surface p-6 sm:p-8 shadow-[var(--sd-shadow-card)] max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-9 w-9 rounded-[10px] bg-surface-subtle border border-border text-ink flex items-center justify-center shrink-0">
            <ScanLine className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink truncate">{fileName}</p>
            <p className="text-xs text-muted">AI extraction pipeline active</p>
          </div>
        </div>
        <span className="text-xs font-mono font-semibold text-accent tabular-nums">
          {pct}%
        </span>
      </div>

      <ProgressBar value={pct} shimmer />

      <div className="mt-6 space-y-3">
        {PROCESSING_STAGES.map((stage, idx) => {
          const isDone = idx < currentStageIndex;
          const isActive = idx === currentStageIndex;

          return (
            <motion.div
              key={stage.id}
              initial={{ opacity: 0.5, x: -4 }}
              animate={{
                opacity: isDone || isActive ? 1 : 0.45,
                x: 0,
              }}
              className={cn(
                "flex items-center gap-3.5 rounded-[14px] border p-3.5 transition-colors",
                isActive
                  ? "border-accent-tint-border bg-accent-tint/45"
                  : isDone
                  ? "border-success-border bg-success-tint/35"
                  : "border-border bg-surface-subtle/50"
              )}
            >
              <div className="shrink-0">
                {isDone ? (
                  <motion.span
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 450, damping: 24 }}
                    className="h-6 w-6 rounded-full bg-success text-white flex items-center justify-center"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </motion.span>
                ) : isActive ? (
                  <span className="h-6 w-6 rounded-full bg-accent-tint flex items-center justify-center">
                    <Spinner size="sm" />
                  </span>
                ) : (
                  <span className="h-6 w-6 rounded-full border border-border-strong bg-surface text-[11px] font-mono text-muted flex items-center justify-center">
                    {idx + 1}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">{stage.label}</p>
                <p className="text-xs text-muted">{stage.detail}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
