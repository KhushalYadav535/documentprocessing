"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Binary,
  Calculator,
  Check,
  Copy,
  FileSearch,
  Fingerprint,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { DocumentRecord } from "@/lib/types";
import { Badge, BadgeTone } from "@/components/atoms/Badge";
import { ConfidenceBar } from "@/components/atoms/ConfidenceBar";
import { Divider } from "@/components/atoms/Divider";
import {
  decodeIfsc,
  decodePanEntity,
  validateGstinFull,
} from "@/lib/statutoryMath";
import { formatDateTime } from "@/lib/utils";

export interface ForensicsPanelProps {
  document: DocumentRecord;
}

function riskToTone(risk: "Low" | "Medium" | "High"): BadgeTone {
  if (risk === "Low") return "success";
  if (risk === "Medium") return "warning";
  return "danger";
}

export function ForensicsPanel({ document }: ForensicsPanelProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  const forensics = document.forensics;
  const decodedCodes = document.decodedCodes ?? [];

  const statutoryAnalysis = useMemo(() => {
    const gstinFields = document.fields.filter(
      (f) =>
        f.key.toLowerCase().includes("gstin") ||
        (/^[0-9]{2}[A-Z]{5}/.test(f.value.trim()) && f.value.trim().length <= 16)
    );
    const panFields = document.fields.filter(
      (f) =>
        f.key.toLowerCase().includes("pan") ||
        /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(f.value.trim().toUpperCase())
    );
    const ifscFields = document.fields.filter(
      (f) =>
        f.key.toLowerCase().includes("ifsc") ||
        /^[A-Z]{4}0[A-Z0-9]{6}$/.test(f.value.trim().toUpperCase())
    );

    return {
      gstins: gstinFields.map((f) => ({
        field: f,
        result: validateGstinFull(f.value),
      })),
      pans: panFields.map((f) => ({
        field: f,
        result: decodePanEntity(f.value),
      })),
      ifscs: ifscFields.map((f) => ({
        field: f,
        result: decodeIfsc(f.value),
      })),
    };
  }, [document.fields]);

  const handleCopySha = async () => {
    if (!forensics?.sha256) return;
    try {
      await navigator.clipboard.writeText(forensics.sha256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted headless contexts
    }
  };

  const riskLevel = forensics?.tamperingRisk ?? "Low";
  const tamperFlags = forensics?.tamperFlags ?? [];

  return (
    <div className="space-y-4">
      {/* 1. Tamper Risk & Duplicate Fingerprint Summary */}
      <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 shadow-[var(--sd-shadow-card)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {riskLevel === "Low" && !forensics?.duplicateOfFileName ? (
              <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-danger shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Tamper Forensics &amp; Byte Integrity
              </h3>
              <p className="text-xs text-muted">
                Zero-API client-side SHA-256 fingerprint, PDF structure audit &amp; scan optics
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {forensics?.duplicateOfFileName && (
              <Badge tone="warning">
                Duplicate of {forensics.duplicateOfFileName}
              </Badge>
            )}
            <Badge tone={riskToTone(riskLevel)}>
              {riskLevel} Tamper Risk
            </Badge>
          </div>
        </div>

        {/* Tamper Flags or Clean Confirmation */}
        {tamperFlags.length > 0 ? (
          <div className="space-y-2">
            {tamperFlags.map((flag, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-[12px] border border-danger-border bg-danger-tint/45 px-3.5 py-2.5 text-xs text-danger-ink"
              >
                <AlertTriangle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
                <span className="leading-relaxed">{flag}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-[12px] border border-success-border bg-success-tint/45 px-3.5 py-2.5 text-xs text-success-ink">
            <ShieldCheck className="h-4 w-4 text-success shrink-0" />
            <span>
              No consumer design-editor traces or anomalous PDF incremental rewrites flagged.
            </span>
          </div>
        )}

        <Divider />

        {/* SHA-256 Fingerprint */}
        <div className="rounded-[12px] border border-border bg-surface-subtle/60 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
              <Fingerprint className="h-3.5 w-3.5 text-accent" />
              SHA-256 Content Digest
            </span>
            {forensics?.sha256 && (
              <button
                type="button"
                onClick={handleCopySha}
                className="inline-flex items-center gap-1 rounded-[8px] border border-border bg-surface px-2 py-1 text-[11px] font-medium text-ink-secondary hover:bg-surface-hover cursor-pointer"
              >
                {copiedHash ? (
                  <>
                    <Check className="h-3 w-3 text-success" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy Hash
                  </>
                )}
              </button>
            )}
          </div>
          <p className="font-mono text-xs text-ink break-all">
            {forensics?.sha256 ?? "Not computed for legacy preset without raw file bytes"}
          </p>
        </div>

        {/* PDF Structural Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-[12px] border border-border bg-surface-subtle/50 p-3">
            <p className="text-[11px] text-muted">PDF Producer</p>
            <p className="mt-0.5 text-xs font-mono font-medium text-ink break-words">
              {forensics?.producer ?? "N/A (Raster Image / Non-PDF)"}
            </p>
          </div>
          <div className="rounded-[12px] border border-border bg-surface-subtle/50 p-3">
            <p className="text-[11px] text-muted">Creator Software</p>
            <p className="mt-0.5 text-xs font-mono font-medium text-ink break-words">
              {forensics?.creator ?? "N/A"}
            </p>
          </div>
          <div className="rounded-[12px] border border-border bg-surface-subtle/50 p-3">
            <p className="text-[11px] text-muted">Incremental Save Revisions (%%EOF)</p>
            <p className="mt-0.5 text-xs font-mono font-semibold text-ink">
              {forensics?.revisionCount !== undefined
                ? `${forensics.revisionCount} revision${forensics.revisionCount === 1 ? "" : "s"}`
                : "Single-frame asset"}
            </p>
          </div>
          <div className="rounded-[12px] border border-border bg-surface-subtle/50 p-3">
            <p className="text-[11px] text-muted">PDF Creation / Modified Timestamps</p>
            <p className="mt-0.5 text-xs font-mono text-ink-secondary break-words">
              {forensics?.creationDate
                ? `${formatDateTime(forensics.creationDate)}${
                    forensics.modDate ? ` → ${formatDateTime(forensics.modDate)}` : ""
                  }`
                : "Not present in header"}
            </p>
          </div>
        </div>

        {/* Scan Optics Scores */}
        {(forensics?.sharpnessScore !== undefined ||
          forensics?.brightnessScore !== undefined) && (
          <div className="rounded-[12px] border border-border bg-surface-subtle/50 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
              <FileSearch className="h-3.5 w-3.5 text-cyan" />
              Canvas Scan Optics
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {forensics.sharpnessScore !== undefined && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-ink-secondary">Edge Sharpness</span>
                    <span className="text-[11px] font-mono text-muted">
                      {forensics.sharpnessScore >= 55 ? "Crisp" : "Blurry Scan"}
                    </span>
                  </div>
                  <ConfidenceBar confidence={forensics.sharpnessScore} threshold={55} />
                </div>
              )}
              {forensics.brightnessScore !== undefined && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-ink-secondary">Exposure / Contrast</span>
                    <span className="text-[11px] font-mono text-muted">
                      {forensics.brightnessScore >= 50 ? "Balanced" : "Low Light"}
                    </span>
                  </div>
                  <ConfidenceBar confidence={forensics.brightnessScore} threshold={50} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Statutory Checksum Math & Entity Decoders */}
      <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 shadow-[var(--sd-shadow-card)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-accent" />
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Statutory Mathematical Checksums
              </h3>
              <p className="text-xs text-muted">
                Live GSTN Mod-36 checksum, UIDAI Verhoeff D5 &amp; PAN/IFSC structural decoding
              </p>
            </div>
          </div>
          <Badge tone="accent" dot={false}>
            Deterministic Math
          </Badge>
        </div>

        {statutoryAnalysis.gstins.length === 0 &&
        statutoryAnalysis.pans.length === 0 &&
        statutoryAnalysis.ifscs.length === 0 &&
        !forensics?.aadhaarVerhoeffChecked ? (
          <p className="text-xs text-muted rounded-[12px] border border-border bg-surface-subtle/50 p-3.5">
            No GSTIN, PAN, IFSC, or Aadhaar identifiers present in extracted fields for this document.
          </p>
        ) : (
          <div className="space-y-3">
            {statutoryAnalysis.gstins.map(({ field, result }) => (
              <div
                key={field.id}
                className="rounded-[12px] border border-border bg-surface-subtle/60 p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-muted">
                      {field.label} · Mod-36 Checksum
                    </p>
                    <p className="text-sm font-mono font-semibold text-ink">
                      {field.value}
                    </p>
                  </div>
                  <Badge tone={result.checksumValid ? "success" : "danger"}>
                    {result.checksumValid ? "Mod-36 Verified" : "Checksum Failed"}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="rounded-[8px] border border-border bg-surface px-2.5 py-1.5">
                    <span className="text-[10px] text-muted block">Check Digit</span>
                    <span className="font-mono font-medium text-ink">
                      {result.formatValid
                        ? `Got '${result.actualCheckChar}' (Exp '${result.expectedCheckChar}')`
                        : "Syntax Invalid"}
                    </span>
                  </div>
                  <div className="rounded-[8px] border border-border bg-surface px-2.5 py-1.5">
                    <span className="text-[10px] text-muted block">State Code</span>
                    <span className="font-medium text-ink truncate block">
                      {result.stateName ? `${result.stateCode} · ${result.stateName}` : result.stateCode || "N/A"}
                    </span>
                  </div>
                  <div className="rounded-[8px] border border-border bg-surface px-2.5 py-1.5">
                    <span className="text-[10px] text-muted block">Embedded PAN</span>
                    <span className="font-mono font-medium text-ink">
                      {result.embeddedPan ?? "N/A"}
                    </span>
                  </div>
                  <div className="rounded-[8px] border border-border bg-surface px-2.5 py-1.5">
                    <span className="text-[10px] text-muted block">Entity Class (4th)</span>
                    <span className="font-medium text-ink truncate block">
                      {result.panEntityType ?? "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {statutoryAnalysis.pans.map(({ field, result }) => (
              <div
                key={field.id}
                className="rounded-[12px] border border-border bg-surface-subtle/60 p-3.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="text-[11px] font-medium text-muted">
                    {field.label} · 4th-Character Entity Decoder
                  </p>
                  <p className="text-sm font-mono font-semibold text-ink">
                    {result.pan}{" "}
                    <span className="text-xs font-sans font-normal text-muted">
                      ({result.entityCode ? `'${result.entityCode}' → ` : ""}{result.entityType})
                    </span>
                  </p>
                </div>
                <Badge tone={result.valid ? "success" : "danger"}>
                  {result.valid ? "Valid PAN Syntax" : "Invalid PAN"}
                </Badge>
              </div>
            ))}

            {statutoryAnalysis.ifscs.map(({ field, result }) => (
              <div
                key={field.id}
                className="rounded-[12px] border border-border bg-surface-subtle/60 p-3.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="text-[11px] font-medium text-muted">
                    {field.label} · RBI IFSC Bank Decoder
                  </p>
                  <p className="text-sm font-mono font-semibold text-ink">
                    {result.ifsc}{" "}
                    {result.bankName && (
                      <span className="text-xs font-sans font-normal text-muted">
                        · {result.bankName}
                      </span>
                    )}
                  </p>
                </div>
                <Badge tone={result.valid ? "success" : "danger"}>
                  {result.valid ? "Valid IFSC" : "Invalid IFSC"}
                </Badge>
              </div>
            ))}

            {forensics?.aadhaarVerhoeffChecked && (
              <div className="rounded-[12px] border border-border bg-surface-subtle/60 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-muted">
                    UIDAI Aadhaar · Verhoeff D5 Dihedral Checksum
                  </p>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    Checked mathematically in memory before auto-masking to XXXX-XXXX-####.
                  </p>
                </div>
                <Badge tone={forensics.aadhaarVerhoeffPassed ? "success" : "danger"}>
                  {forensics.aadhaarVerhoeffPassed ? "Verhoeff Passed" : "Verhoeff Failed"}
                </Badge>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Decoded QR Codes & Barcodes */}
      <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 shadow-[var(--sd-shadow-card)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-cyan" />
            <div>
              <h3 className="text-sm font-semibold text-ink">
                QR Code &amp; Barcode Inspector
              </h3>
              <p className="text-xs text-muted">
                Decodes GST e-Invoice Signed JWTs, UPI URIs, Aadhaar XML QRs &amp; 1D barcodes locally
              </p>
            </div>
          </div>
          <Badge tone={decodedCodes.length > 0 ? "cyan" : "neutral"} dot={false}>
            {decodedCodes.length} Detected
          </Badge>
        </div>

        {decodedCodes.length === 0 ? (
          <div className="rounded-[12px] border border-border bg-surface-subtle/50 p-4 flex items-center gap-2.5 text-xs text-muted">
            <Binary className="h-4 w-4 text-muted-light shrink-0" />
            <span>
              No QR code or barcode payload was detected on page 1 of this document. Upload a GST e-Invoice, UPI slip, or parcel label containing a QR/barcode to inspect its decoded fields.
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            {decodedCodes.map((code, idx) => (
              <div
                key={`${code.kind}-${idx}`}
                className="rounded-[14px] border border-border bg-surface-subtle/60 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-accent" />
                    <span className="text-xs font-semibold text-ink">{code.format}</span>
                  </div>
                  <Badge tone="accent" dot={false}>
                    {code.kind.toUpperCase()}
                  </Badge>
                </div>

                {code.parsedFields && Object.keys(code.parsedFields).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {Object.entries(code.parsedFields).map(([k, v]) => (
                      <div
                        key={k}
                        className="rounded-[10px] border border-border bg-surface px-3 py-2"
                      >
                        <p className="text-[10px] font-mono uppercase tracking-wider text-muted">
                          {k}
                        </p>
                        <p className="mt-0.5 text-xs font-mono font-medium text-ink break-all">
                          {v}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-[10px] bg-code-bg px-3 py-2.5 text-[11px] font-mono text-code-ink break-all">
                  {code.rawValue}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
