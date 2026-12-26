"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, Trash2, X } from "lucide-react";
import { DocumentRecord, DocumentStatus } from "@/lib/types";
import { Badge, statusToBadgeTone } from "@/components/atoms/Badge";
import { ConfidenceBar } from "@/components/atoms/ConfidenceBar";
import { IconButton } from "@/components/atoms/IconButton";
import { Button } from "@/components/atoms/Button";
import { DocTypeBadge } from "@/components/molecules/DocTypeBadge";
import { EmptyState } from "@/components/molecules/EmptyState";
import { formatShortDate, cn } from "@/lib/utils";

export interface DocumentsTableProps {
  documents: DocumentRecord[];
  threshold: number;
  selectable?: boolean;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onToggleSelectAll?: (checked: boolean) => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  onDelete?: (id: string) => void;
  emptyActionHref?: string;
}

export function DocumentsTable({
  documents,
  threshold,
  selectable = false,
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
  onApprove,
  onReject,
  onDelete,
  emptyActionHref = "/upload",
}: DocumentsTableProps) {
  const router = useRouter();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmDeleteId(null);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  if (documents.length === 0) {
    return (
      <EmptyState
        title="No matching documents found"
        description="Try clearing your filters or upload a sample Indian invoice, KYC ID, or purchase order."
        ctaLabel="Upload Document"
        onCtaClick={() => router.push(emptyActionHref)}
      />
    );
  }

  const allSelected =
    documents.length > 0 && documents.every((d) => selectedIds.includes(d.id));

  const targetToDelete = documents.find((d) => d.id === confirmDeleteId);

  return (
    <>
      <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border shadow-[var(--sd-shadow-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-surface-subtle/95 backdrop-blur-sm border-b border-border z-10">
              <tr className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                {selectable && (
                  <th className="py-3.5 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all visible documents"
                      checked={allSelected}
                      onChange={(e) => onToggleSelectAll?.(e.target.checked)}
                      className="h-4 w-4 rounded border-border-strong accent-accent cursor-pointer"
                    />
                  </th>
                )}
                <th className="py-3.5 px-4">Document</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Entity / Value</th>
                <th className="py-3.5 px-4">Confidence</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 hidden lg:table-cell">Uploaded</th>
                <th className="py-3.5 pl-4 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {documents.map((doc) => {
                const isSelected = selectedIds.includes(doc.id);
                return (
                  <tr
                    key={doc.id}
                    tabIndex={0}
                    onClick={() => router.push(`/documents/${doc.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/documents/${doc.id}`);
                      }
                    }}
                    className={cn(
                      "group cursor-pointer transition-colors hover:bg-surface-subtle focus:bg-accent-tint/30",
                      isSelected && "bg-accent-tint/35"
                    )}
                  >
                    {selectable && (
                      <td
                        className="py-3.5 pl-5 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Select ${doc.fileName}`}
                          checked={isSelected}
                          onChange={() => onToggleSelect?.(doc.id)}
                          className="h-4 w-4 rounded border-border-strong accent-accent cursor-pointer"
                        />
                      </td>
                    )}

                    <td className="py-3.5 px-4 max-w-[230px]">
                      <p className="font-medium text-ink truncate group-hover:text-accent transition-colors">
                        {doc.fileName}
                      </p>
                      <p className="text-xs text-muted truncate">
                        {doc.fields.length} fields · {doc.processingSeconds}s
                      </p>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <DocTypeBadge type={doc.type} />
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell max-w-[200px]">
                      <p className="font-medium text-ink-secondary truncate">
                        {doc.summaryEntity}
                      </p>
                      {doc.summaryAmount && (
                        <p className="text-xs font-mono text-muted tabular-nums">
                          {doc.summaryAmount}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 min-w-[140px]">
                      <ConfidenceBar
                        confidence={doc.confidence}
                        threshold={threshold}
                      />
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={statusToBadgeTone(doc.status as DocumentStatus)}>
                        {doc.status}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 hidden lg:table-cell whitespace-nowrap text-xs text-muted tabular-nums">
                      {formatShortDate(doc.uploadedAt)}
                    </td>

                    <td
                      className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <IconButton
                          aria-label={`View ${doc.fileName}`}
                          size="sm"
                          onClick={() => router.push(`/documents/${doc.id}`)}
                        >
                          <Eye className="h-4 w-4" />
                        </IconButton>
                        {onApprove && doc.status !== "Approved" && (
                          <IconButton
                            aria-label={`Approve ${doc.fileName}`}
                            size="sm"
                            onClick={() => onApprove(doc.id)}
                            className="text-success-ink hover:bg-success-tint"
                          >
                            <Check className="h-4 w-4" />
                          </IconButton>
                        )}
                        {onReject && doc.status !== "Rejected" && (
                          <IconButton
                            aria-label={`Reject ${doc.fileName}`}
                            size="sm"
                            onClick={() => onReject(doc.id)}
                            className="text-warning-ink hover:bg-warning-tint"
                          >
                            <X className="h-4 w-4" />
                          </IconButton>
                        )}
                        {onDelete && (
                          <IconButton
                            aria-label={`Delete ${doc.fileName}`}
                            variant="danger"
                            size="sm"
                            onClick={() => setConfirmDeleteId(doc.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Accessible Delete Confirm Modal */}
      {targetToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-xs p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="w-full max-w-md rounded-[var(--sd-radius-card)] bg-surface border border-border p-6 shadow-[var(--sd-shadow-float)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="delete-modal-title" className="text-base font-semibold text-ink">
              Delete document record?
            </h3>
            <p className="mt-2 text-sm text-muted">
              This will permanently remove{" "}
              <span className="font-medium text-ink">{targetToDelete.fileName}</span>{" "}
              from the local register. You can restore all seeded records anytime in Settings.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDeleteId(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  onDelete?.(targetToDelete.id);
                  setConfirmDeleteId(null);
                }}
              >
                Delete Record
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
