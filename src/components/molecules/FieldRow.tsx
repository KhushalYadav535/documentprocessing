"use client";

import React, { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { ExtractedField } from "@/lib/types";
import { ConfidenceBar } from "@/components/atoms/ConfidenceBar";
import { Badge } from "@/components/atoms/Badge";
import { IconButton } from "@/components/atoms/IconButton";
import { Input } from "@/components/atoms/Input";
import { cn } from "@/lib/utils";

export interface FieldRowProps {
  field: ExtractedField;
  threshold: number;
  highlighted?: boolean;
  onHover?: (fieldId: string | null) => void;
  onSave: (fieldId: string, nextValue: string) => void;
}

export function FieldRow({
  field,
  threshold,
  highlighted = false,
  onHover,
  onSave,
}: FieldRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(field.value);

  const handleCommit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== field.value) {
      onSave(field.id, trimmed);
    }
    setEditing(false);
  };

  const handleCancel = () => {
    setDraft(field.value);
    setEditing(false);
  };

  const needsReview = field.confidence < threshold;

  return (
    <div
      onMouseEnter={() => onHover?.(field.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cn(
        "group rounded-[14px] border p-3.5 transition-all duration-150",
        highlighted
          ? "border-accent bg-accent-tint/50 shadow-[0_0_0_1px_var(--sd-accent-tint-border)]"
          : needsReview
          ? "border-warning-border bg-warning-tint/35 hover:border-warning"
          : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle/70"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-muted truncate">{field.label}</span>
          {field.edited && (
            <Badge tone="cyan" dot={false} className="text-[10px] px-1.5 py-0">
              Edited
            </Badge>
          )}
          {needsReview && !field.edited && (
            <Badge tone="warning" dot={false} className="text-[10px] px-1.5 py-0">
              Low conf.
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ConfidenceBar confidence={field.confidence} threshold={threshold} className="w-28" />
          {!editing && (
            <IconButton
              aria-label={`Edit ${field.label}`}
              size="sm"
              onClick={() => {
                setDraft(field.value);
                setEditing(true);
              }}
              className="opacity-70 group-hover:opacity-100"
            >
              <Pencil className="h-3.5 w-3.5" />
            </IconButton>
          )}
        </div>
      </div>

      {editing ? (
        <div className="mt-2.5 flex items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCommit();
              if (e.key === "Escape") handleCancel();
            }}
            autoFocus
            className="h-9 text-sm"
            aria-label={`Edit value for ${field.label}`}
          />
          <IconButton
            aria-label="Save field"
            variant="primary"
            size="sm"
            onClick={handleCommit}
          >
            <Check className="h-4 w-4" />
          </IconButton>
          <IconButton
            aria-label="Cancel edit"
            variant="secondary"
            size="sm"
            onClick={handleCancel}
          >
            <X className="h-4 w-4" />
          </IconButton>
        </div>
      ) : (
        <div className="mt-1.5 text-sm font-medium text-ink break-words tabular-nums">
          {field.value}
        </div>
      )}
    </div>
  );
}
