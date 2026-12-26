"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Play, Search, Sparkles, UploadCloud } from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { KpiRow } from "@/components/organisms/KpiRow";
import { VolumeChart } from "@/components/organisms/VolumeChart";
import { TypeDonut } from "@/components/organisms/TypeDonut";
import { DocumentsTable } from "@/components/organisms/DocumentsTable";
import { Button } from "@/components/atoms/Button";

export default function DashboardPage() {
  const { documents, settings, updateStatus, deleteDocument } = useDemoStore();
  const recentDocs = documents.slice(0, 5);
  const reviewCount = documents.filter((d) => d.status === "Needs Review").length;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Operations Overview"
        title="Automation"
        italicWord="Command Center"
        subtitle="Real-time extraction throughput, confidence posture, and recent Indian enterprise documents."
        actionSlot={
          <>
            <Link href="/search">
              <Button variant="secondary" size="md" leftIcon={<Search className="h-4 w-4" />}>
                Smart Search
              </Button>
            </Link>
            <Link href="/upload">
              <Button variant="primary" size="md" magnetic leftIcon={<UploadCloud className="h-4 w-4" />}>
                Upload Document
              </Button>
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        <KpiRow documents={documents} />

        {/* Sleek End-to-End Pipeline Ribbon */}
        <div className="rounded-[var(--sd-radius-card)] border border-accent-tint-border bg-gradient-to-r from-surface via-accent-tint/40 to-cyan-tint/45 p-4 sm:p-5 shadow-[var(--sd-shadow-card)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-accent inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Live Processing Pipeline
            </p>
            <p className="text-sm font-medium text-ink">
              Upload any file or pick a sample to watch OCR, field extraction, and GSTIN validation run end-to-end.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {["01 Ingest", "02 Laser OCR", "03 Validate", "04 Approve"].map((step, i) => (
              <span
                key={step}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface/90 px-2.5 py-1 text-[11px] font-mono font-medium text-ink-secondary"
              >
                <CheckCircle2 className="h-3 w-3 text-success" />
                {step}
                {i < 3 && <span className="sr-only">then</span>}
              </span>
            ))}
            <Link href="/#live-flow-cinema">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Play className="h-3 w-3 text-accent fill-accent" />}
              >
                Watch Reel
              </Button>
            </Link>
          </div>
        </div>

        {/* Quick Actions Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/upload?sample=invoice"
            className="group rounded-[16px] border border-border bg-surface p-4 flex items-center justify-between gap-3 hover:border-accent-tint-border hover:shadow-[var(--sd-shadow-card)] transition-all"
          >
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-accent">Quick Action</p>
              <p className="text-sm font-semibold text-ink mt-0.5">Process Sample Tax Invoice</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
          </Link>

          <Link
            href="/documents?status=Needs+Review"
            className="group rounded-[16px] border border-border bg-surface p-4 flex items-center justify-between gap-3 hover:border-warning-border hover:shadow-[var(--sd-shadow-card)] transition-all"
          >
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-warning-ink flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" /> Exception Queue
              </p>
              <p className="text-sm font-semibold text-ink mt-0.5">
                Review {reviewCount} Flagged Document{reviewCount === 1 ? "" : "s"}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted group-hover:text-warning-ink group-hover:translate-x-0.5 transition-all" />
          </Link>

          <Link
            href="/upload?sample=kyc"
            className="group rounded-[16px] border border-border bg-surface p-4 flex items-center justify-between gap-3 hover:border-accent-tint-border hover:shadow-[var(--sd-shadow-card)] transition-all"
          >
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-cyan-hover">KYC Compliance</p>
              <p className="text-sm font-semibold text-ink mt-0.5">Test Masked Aadhaar Extraction</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted group-hover:text-cyan-hover group-hover:translate-x-0.5 transition-all" />
          </Link>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7">
            <VolumeChart documents={documents} />
          </div>
          <div className="lg:col-span-5">
            <TypeDonut documents={documents} />
          </div>
        </div>

        {/* Recent Documents */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Recent Documents</h2>
              <p className="text-xs text-muted">Click any row to inspect fields, bounding boxes, and JSON output</p>
            </div>
            <Link href="/documents">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                View All ({documents.length})
              </Button>
            </Link>
          </div>

          <DocumentsTable
            documents={recentDocs}
            threshold={settings.confidenceThreshold}
            onApprove={(id) => updateStatus(id, "Approved")}
            onReject={(id) => updateStatus(id, "Rejected")}
            onDelete={(id) => deleteDocument(id)}
          />
        </div>
      </div>
    </AppShell>
  );
}
