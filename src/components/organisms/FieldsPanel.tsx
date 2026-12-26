"use client";

import React from "react";
import { Clock, Sparkles } from "lucide-react";
import { DocumentRecord } from "@/lib/types";
import { FieldRow } from "@/components/molecules/FieldRow";

export interface FieldsPanelProps {
  document: DocumentRecord;
  threshold: number;
  activeFieldId: string | null;
  onHoverField: (fieldId: string | null) => void;
  onSaveField: (fieldId: string, nextValue: string) => void;
}

export function FieldsPanel({
  document,
  threshold,
  activeFieldId,
  onHoverField,
  onSaveField,
}: FieldsPanelProps) {
  return (
    <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 shadow-[var(--sd-shadow-card)] space-y-4">
      {/* Speed & time comparison callout (PRD §6) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-accent-tint/60 border border-accent-tint-border px-3.5 py-2.5">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-accent-hover">
          <Sparkles className="h-4 w-4 shrink-0" />
          Processed in <strong className="font-mono">{document.processingSeconds}s</strong>
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted">
          <Clock className="h-3.5 w-3.5" />
          Manual entry would take ~{document.manualMinutesEstimate} min
        </span>
      </div>

      <div className="space-y-2.5">
        {document.fields.map((field) => (
          <FieldRow
            key={field.id}
            field={field}
            threshold={threshold}
            highlighted={activeFieldId === field.id}
            onHover={onHoverField}
            onSave={onSaveField}
          />
        ))}
      </div>
    </div>
  );
}
