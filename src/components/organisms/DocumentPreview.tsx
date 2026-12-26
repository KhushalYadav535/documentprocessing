"use client";

import React, { useState } from "react";
import { ShieldCheck, FileText, User, Eye, Layers } from "lucide-react";
import { DocumentRecord } from "@/lib/types";
import { cn, formatInr } from "@/lib/utils";
import { Badge } from "@/components/atoms/Badge";

export interface DocumentPreviewProps {
  document: DocumentRecord;
  activeFieldId: string | null;
  onSelectField?: (fieldId: string | null) => void;
}

export function DocumentPreview({
  document,
  activeFieldId,
  onSelectField,
}: DocumentPreviewProps) {
  const hasRealPreview = Boolean(document.previewImageUrl);
  const [viewMode, setViewMode] = useState<"scan" | "structured">(
    hasRealPreview ? "scan" : "structured"
  );

  const isKyc = document.type === "KYC / ID";

  const getFieldValue = (keys: string[]) =>
    document.fields.find((f) => keys.includes(f.key))?.value;

  const activeField = document.fields.find((f) => f.id === activeFieldId);

  return (
    <div className="rounded-[var(--sd-radius-card)] bg-surface-subtle border border-border p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-medium text-muted flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 text-accent" />
          {hasRealPreview
            ? `${document.extractionSource ?? "Scanned Page"} · Hover fields to highlight`
            : "Document Canvas · Hover fields to inspect zones"}
        </span>

        <div className="flex items-center gap-2">
          {hasRealPreview && (
            <div className="inline-flex rounded-[9px] border border-border bg-surface p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("scan")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-[7px] px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors",
                  viewMode === "scan"
                    ? "bg-accent-tint text-accent-hover"
                    : "text-muted hover:text-ink"
                )}
              >
                <Eye className="h-3 w-3" />
                Scan
              </button>
              <button
                type="button"
                onClick={() => setViewMode("structured")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-[7px] px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors",
                  viewMode === "structured"
                    ? "bg-accent-tint text-accent-hover"
                    : "text-muted hover:text-ink"
                )}
              >
                <Layers className="h-3 w-3" />
                Sheet
              </button>
            </div>
          )}

          <Badge tone="neutral" dot={false} className="text-[10px] font-mono">
            {document.fileSizeLabel}
          </Badge>
        </div>
      </div>

      {/* Paper Sheet Container */}
      <div
        className={cn(
          "relative mx-auto w-full max-w-[560px] rounded-[14px] bg-surface border border-border-strong shadow-[var(--sd-shadow-paper)] overflow-hidden select-none",
          !(hasRealPreview && viewMode === "scan") && "aspect-[1/1.28]"
        )}
      >
        {hasRealPreview && viewMode === "scan" && document.previewImageUrl ? (
          /* Real Rendered Page 1 from Uploaded PDF / Image */
          <div className="relative w-full bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={document.previewImageUrl}
              alt={`Uploaded preview of ${document.fileName}`}
              className="block w-full h-auto"
            />
          </div>
        ) : (
          <>
            <div className="h-2 w-full bg-gradient-to-r from-accent via-cyan to-accent/60" />
            <div className="p-5 sm:p-7 h-full flex flex-col justify-between text-ink text-[11px] sm:text-xs">
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-accent font-semibold">
                      {document.type}
                    </p>
                    <h4 className="mt-0.5 text-sm sm:text-base font-semibold text-ink">
                      {document.summaryEntity}
                    </h4>
                  </div>
                  <div className="text-right font-mono text-[10px] text-muted">
                    <p>{document.extractionSource ?? "OCR LAYER READY"}</p>
                    <p>{document.confidence}% AVG CONF</p>
                  </div>
                </div>

                {isKyc ? (
                  <div className="mt-5 rounded-[12px] border border-border bg-surface-subtle/70 p-4 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-2.5">
                      <span className="font-semibold text-[11px] uppercase tracking-wider text-ink-secondary">
                        Identity Verification Card (Masked)
                      </span>
                      <ShieldCheck className="h-4 w-4 text-success" />
                    </div>

                    <div className="flex gap-4 items-start">
                      <div className="h-20 w-16 rounded-[10px] bg-accent-tint border border-accent-tint-border flex flex-col items-center justify-center text-accent shrink-0">
                        <User className="h-7 w-7" />
                        <span className="text-[8px] font-mono mt-1">PHOTO</span>
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <p className="font-semibold text-sm text-ink">
                          {getFieldValue(["full_name"]) ?? document.summaryEntity}
                        </p>
                        <p className="text-muted">
                          DOB: <span className="text-ink font-mono">{getFieldValue(["dob"]) ?? "—"}</span>
                        </p>
                        <p className="text-muted">
                          PAN: <span className="text-ink font-mono">{getFieldValue(["pan_number"]) ?? "—"}</span>
                        </p>
                      </div>
                    </div>

                    <div className="rounded-[8px] bg-surface border border-border py-2.5 px-3 text-center">
                      <p className="text-[10px] uppercase tracking-wider text-muted">
                        Masked Unique Reference
                      </p>
                      <p className="mt-0.5 font-mono text-base font-semibold tracking-widest text-ink">
                        {getFieldValue(["id_number"]) ?? "XXXX-XXXX-4821"}
                      </p>
                    </div>

                    <div className="pt-1">
                      <p className="text-[10px] uppercase tracking-wider text-muted">
                        Registered Address
                      </p>
                      <p className="mt-0.5 text-ink-secondary leading-relaxed">
                        {getFieldValue(["address"]) ?? "—"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {document.fields.slice(0, 4).map((f) => (
                        <div
                          key={f.id}
                          className="rounded-[8px] bg-surface-subtle/80 border border-border p-2.5"
                        >
                          <p className="text-[9px] uppercase tracking-wider text-muted">
                            {f.label}
                          </p>
                          <p className="mt-0.5 font-medium text-ink truncate font-mono text-[11px]">
                            {f.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 rounded-[10px] border border-border overflow-hidden">
                      <div className="bg-surface-subtle px-3 py-2 border-b border-border flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted">
                        <span>
                          {document.transactions
                            ? "Extracted Ledger Entries"
                            : document.lineItems
                            ? "Line Item Breakdown"
                            : "Structured Particulars"}
                        </span>
                        <span>Amount</span>
                      </div>
                      <div className="divide-y divide-border">
                        {document.transactions ? (
                          document.transactions.slice(0, 5).map((tx, idx) => (
                            <div
                              key={idx}
                              className="px-3 py-2 flex items-center justify-between gap-2 text-[10px]"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-ink truncate">{tx.narration}</p>
                                <p className="text-muted font-mono">{tx.date}</p>
                              </div>
                              <span
                                className={cn(
                                  "font-mono font-semibold tabular-nums shrink-0",
                                  tx.credit ? "text-success-ink" : "text-ink"
                                )}
                              >
                                {tx.credit
                                  ? `+${formatInr(tx.credit)}`
                                  : `-${formatInr(tx.debit ?? 0)}`}
                              </span>
                            </div>
                          ))
                        ) : document.lineItems ? (
                          document.lineItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-ink truncate">
                                  {item.description}
                                </p>
                                <p className="text-[10px] text-muted font-mono">
                                  Qty {item.qty} × {formatInr(item.rate)}
                                </p>
                              </div>
                              <span className="font-mono font-semibold text-ink tabular-nums shrink-0">
                                {formatInr(item.amount)}
                              </span>
                            </div>
                          ))
                        ) : (
                          document.fields.slice(2).map((f) => (
                            <div
                              key={f.id}
                              className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                            >
                              <span className="text-muted">{f.label}</span>
                              <span className="font-mono font-medium text-ink truncate">
                                {f.value}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-3 border-t border-border flex items-end justify-between gap-3">
                <div className="space-y-0.5 text-[10px] text-muted font-mono">
                  <p>VERIFIED BY SENTIENT OCR</p>
                  <p>{document.extractionSource ?? "DEMO ARTIFACT"}</p>
                </div>
                {document.summaryAmount && (
                  <div className="rounded-[10px] bg-accent-tint/70 border border-accent-tint-border px-3.5 py-2 text-right">
                    <p className="text-[9px] uppercase tracking-wider text-accent font-semibold">
                      Extracted Total
                    </p>
                    <p className="text-sm sm:text-base font-mono font-bold text-ink tabular-nums">
                      {document.summaryAmount}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Interactive Bounding Box Highlight Overlays */}
        <div className="pointer-events-none absolute inset-0">
          {document.fields.map((field) => {
            if (!field.box) return null;
            const isActive = activeFieldId === field.id;
            return (
              <button
                key={field.id}
                type="button"
                aria-label={`Highlight ${field.label}`}
                onMouseEnter={() => onSelectField?.(field.id)}
                onMouseLeave={() => onSelectField?.(null)}
                onClick={() =>
                  onSelectField?.(activeFieldId === field.id ? null : field.id)
                }
                style={{
                  left: `${field.box.x}%`,
                  top: `${field.box.y}%`,
                  width: `${field.box.w}%`,
                  height: `${field.box.h}%`,
                }}
                className={cn(
                  "pointer-events-auto absolute rounded-[6px] transition-all duration-150 cursor-pointer",
                  isActive
                    ? "border-2 border-accent bg-accent/14 shadow-[0_0_0_4px_rgba(79,70,229,0.16)]"
                    : "border border-transparent hover:border-accent/45 hover:bg-accent/5"
                )}
              >
                {isActive && (
                  <span className="absolute -top-6 left-0 rounded-[6px] bg-ink text-white px-2 py-0.5 text-[10px] font-medium whitespace-nowrap shadow-sm z-20">
                    {field.label} · {field.confidence}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {activeField && (
        <p className="mt-3 text-center text-xs text-accent font-medium">
          Highlighting region: {activeField.label} ({activeField.value})
        </p>
      )}
    </div>
  );
}
