import React from "react";
import { AuditEntry } from "@/lib/types";
import { Badge, BadgeTone } from "@/components/atoms/Badge";
import { formatDateTime } from "@/lib/utils";

export interface AuditItemProps {
  entry: AuditEntry;
  isLast: boolean;
}

const actionTone: Record<AuditEntry["action"], BadgeTone> = {
  Uploaded: "neutral",
  Processed: "accent",
  Edited: "cyan",
  Approved: "success",
  Rejected: "danger",
  "Re-upload Requested": "warning",
};

export function AuditItem({ entry, isLast }: AuditItemProps) {
  return (
    <div className="relative flex gap-3.5 pb-5">
      {!isLast && (
        <span
          aria-hidden="true"
          className="absolute left-[11px] top-6 bottom-0 w-px bg-border"
        />
      )}
      <span className="relative z-10 mt-1 h-6 w-6 rounded-full border border-border-strong bg-surface flex items-center justify-center shrink-0">
        <span className="h-2 w-2 rounded-full bg-accent" />
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone={actionTone[entry.action]} dot={false} className="text-[11px]">
              {entry.action}
            </Badge>
            <span className="text-xs font-medium text-ink-secondary">{entry.actor}</span>
          </div>
          <span className="text-[11px] font-mono text-muted tabular-nums">
            {formatDateTime(entry.timestamp)}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted leading-relaxed">{entry.detail}</p>
      </div>
    </div>
  );
}
