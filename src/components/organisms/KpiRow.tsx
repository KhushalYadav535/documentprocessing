"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Clock, FileCheck2 } from "lucide-react";
import { DocumentRecord } from "@/lib/types";
import { StatCard } from "@/components/molecules/StatCard";

export interface KpiRowProps {
  documents: DocumentRecord[];
}

export function KpiRow({ documents }: KpiRowProps) {
  const totalCount = documents.length;
  const avgConfidence =
    totalCount > 0
      ? Math.round(
          documents.reduce((sum, d) => sum + d.confidence, 0) / totalCount
        )
      : 0;
  const needsReviewCount = documents.filter(
    (d) => d.status === "Needs Review"
  ).length;
  const approvedCount = documents.filter((d) => d.status === "Approved").length;
  const totalMinutesSaved = documents.reduce(
    (sum, d) => sum + d.manualMinutesEstimate,
    0
  );
  const hoursSaved = Number((totalMinutesSaved / 60).toFixed(1));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        index={0}
        label="Documents Processed"
        value={totalCount}
        delta={`${approvedCount} approved`}
        deltaTone="success"
        icon={<FileCheck2 className="h-4.5 w-4.5" />}
        sublabel="Across GST invoices, KYC, POs & ledgers"
      />
      <StatCard
        index={1}
        label="Avg. Extraction Confidence"
        value={avgConfidence}
        suffix="%"
        delta={avgConfidence >= 90 ? "High precision" : "Calibrated"}
        deltaTone={avgConfidence >= 90 ? "accent" : "warning"}
        icon={<CheckCircle2 className="h-4.5 w-4.5" />}
        sublabel="Field-level weighted OCR accuracy"
      />
      <StatCard
        index={2}
        label="Needs Human Review"
        value={needsReviewCount}
        delta={needsReviewCount > 0 ? "Action queue" : "All clear"}
        deltaTone={needsReviewCount > 0 ? "warning" : "success"}
        icon={<AlertCircle className="h-4.5 w-4.5" />}
        sublabel="Flagged below threshold or check failed"
      />
      <StatCard
        index={3}
        label="Est. Time Saved"
        value={hoursSaved}
        decimals={1}
        suffix=" hrs"
        delta="~12m / doc"
        deltaTone="cyan"
        icon={<Clock className="h-4.5 w-4.5" />}
        sublabel={`${totalMinutesSaved} mins vs manual data entry`}
      />
    </div>
  );
}
