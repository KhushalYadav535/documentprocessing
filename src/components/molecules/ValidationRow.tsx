import React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { ValidationCheck } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface ValidationRowProps {
  check: ValidationCheck;
}

export function ValidationRow({ check }: ValidationRowProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[14px] border p-3.5",
        check.passed
          ? "border-border bg-surface-subtle/60"
          : "border-danger-border bg-danger-tint/45"
      )}
    >
      <span className="mt-0.5 shrink-0">
        {check.passed ? (
          <CheckCircle2 className="h-4.5 w-4.5 text-success" />
        ) : (
          <AlertTriangle className="h-4.5 w-4.5 text-danger" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-ink">{check.label}</p>
          <span
            className={cn(
              "text-[11px] font-semibold uppercase tracking-wider",
              check.passed ? "text-success-ink" : "text-danger-ink"
            )}
          >
            {check.passed ? "Passed" : "Flagged"}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">{check.note}</p>
      </div>
    </div>
  );
}
