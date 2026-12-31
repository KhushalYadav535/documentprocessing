"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Check, RotateCw, X } from "lucide-react";
import { DocumentRecord, DocumentStatus } from "@/lib/types";
import { Button } from "@/components/atoms/Button";
import { Badge, statusToBadgeTone } from "@/components/atoms/Badge";
import { DocTypeBadge } from "@/components/molecules/DocTypeBadge";
import { DocumentPreview } from "@/components/organisms/DocumentPreview";
import { FieldsPanel } from "@/components/organisms/FieldsPanel";
import { ValidationsPanel } from "@/components/organisms/ValidationsPanel";
import { ForensicsPanel } from "@/components/organisms/ForensicsPanel";
import { JsonPanel } from "@/components/organisms/JsonPanel";
import { AuditTimeline } from "@/components/organisms/AuditTimeline";
import { cn, formatDateTime } from "@/lib/utils";

export interface DetailLayoutProps {
  document: DocumentRecord;
  threshold: number;
  onSaveField: (fieldId: string, nextValue: string) => void;
  onApprove: () => void;
  onReject: () => void;
  onRequestReupload: () => void;
  onCopySuccess: () => void;
}

type InspectorTab = "fields" | "validations" | "forensics" | "json" | "audit";

export function DetailLayout({
  document,
  threshold,
  onSaveField,
  onApprove,
  onReject,
  onRequestReupload,
  onCopySuccess,
}: DetailLayoutProps) {
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [tab, setTab] = useState<InspectorTab>("fields");

  const failedValidations = document.validations.filter((v) => !v.passed).length;
  const riskLabel =
    document.forensics?.tamperingRisk && document.forensics.tamperingRisk !== "Low"
      ? `${document.forensics.tamperingRisk} risk`
      : document.decodedCodes?.length
      ? `${document.decodedCodes.length} QR`
      : undefined;

  const tabs: { id: InspectorTab; label: string; count?: string | number }[] = [
    { id: "fields", label: "Extracted Fields", count: document.fields.length },
    {
      id: "validations",
      label: "Validations",
      count: failedValidations > 0 ? `${failedValidations} flagged` : document.validations.length,
    },
    { id: "forensics", label: "Forensics & QR", count: riskLabel },
    { id: "json", label: "JSON & OCR" },
    { id: "audit", label: "Audit Trail", count: document.auditTrail.length },
  ];

  return (
    <div className="space-y-6">
      {/* Sticky Detail Action Bar (PRD §9.3) */}
      <div className="sticky top-16 z-10 -mx-4 sm:-mx-8 px-4 sm:px-8 py-3.5 bg-bg/90 backdrop-blur-md border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <Link href="/documents">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Register
            </Button>
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-semibold text-ink truncate max-w-[280px] sm:max-w-md">
                {document.fileName}
              </h1>
              <DocTypeBadge type={document.type} />
              <Badge tone={statusToBadgeTone(document.status as DocumentStatus)}>
                {document.status}
              </Badge>
            </div>
            <p className="text-xs text-muted mt-0.5 tabular-nums">
              {document.summaryEntity}
              {document.customSchemaName ? ` · Schema: ${document.customSchemaName}` : ""}
              {document.ocrLanguage && document.ocrLanguage !== "eng"
                ? ` · OCR: ${document.ocrLanguage}`
                : ""}{" "}
              · Uploaded {formatDateTime(document.uploadedAt)} ·{" "}
              <span className="font-mono font-medium text-ink-secondary">
                {document.confidence}% avg confidence
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={onRequestReupload}
            leftIcon={<RotateCw className="h-3.5 w-3.5" />}
          >
            Request Re-upload
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={document.status === "Rejected"}
            onClick={onReject}
            leftIcon={<X className="h-3.5 w-3.5" />}
          >
            Reject
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={document.status === "Approved"}
            onClick={onApprove}
            leftIcon={<Check className="h-3.5 w-3.5" />}
          >
            {document.status === "Approved" ? "Approved" : "Approve"}
          </Button>
        </div>
      </div>

      {/* 2-Column Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-36">
          <DocumentPreview
            document={document}
            activeFieldId={activeFieldId}
            onSelectField={setActiveFieldId}
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          {/* Tab Bar */}
          <div
            role="tablist"
            aria-label="Document inspection views"
            className="inline-flex flex-wrap gap-1 rounded-[14px] border border-border bg-surface p-1 shadow-xs"
          >
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "relative inline-flex items-center gap-2 rounded-[10px] px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                    active ? "text-accent-hover" : "text-muted hover:text-ink"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sd-detail-tab"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-[10px] bg-accent-tint border border-accent-tint-border"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                  {t.count !== undefined && (
                    <span className="relative z-10 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-mono text-ink-secondary border border-border">
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {tab === "fields" && (
            <FieldsPanel
              document={document}
              threshold={threshold}
              activeFieldId={activeFieldId}
              onHoverField={setActiveFieldId}
              onSaveField={onSaveField}
            />
          )}

          {tab === "validations" && (
            <ValidationsPanel checks={document.validations} />
          )}

          {tab === "forensics" && <ForensicsPanel document={document} />}

          {tab === "json" && (
            <JsonPanel document={document} onCopySuccess={onCopySuccess} />
          )}

          {tab === "audit" && <AuditTimeline entries={document.auditTrail} />}
        </div>
      </div>
    </div>
  );
}
