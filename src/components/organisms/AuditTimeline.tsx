import React from "react";
import { AuditEntry } from "@/lib/types";
import { AuditItem } from "@/components/molecules/AuditItem";

export interface AuditTimelineProps {
  entries: AuditEntry[];
}

export function AuditTimeline({ entries }: AuditTimelineProps) {
  return (
    <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 shadow-[var(--sd-shadow-card)]">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-ink">Immutable Audit Trail</h3>
        <p className="text-xs text-muted">
          Timestamped extraction, edits, and reviewer sign-offs
        </p>
      </div>
      <div>
        {entries.map((entry, idx) => (
          <AuditItem
            key={entry.id}
            entry={entry}
            isLast={idx === entries.length - 1}
          />
        ))}
      </div>
    </div>
  );
}
