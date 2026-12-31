"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Landmark,
  Languages,
  Receipt,
  Scissors,
  ShieldCheck,
  Truck,
  UploadCloud,
} from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { OCR_LANGUAGE_OPTIONS } from "@/lib/customSchemas";
import { scanBrowserFile, BrowserScanResult } from "@/lib/fileScanner";
import { DocumentRecord, OcrLanguageCode, SamplePresetKey } from "@/lib/types";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { formatFileSize, UploadDropzone } from "@/components/molecules/UploadDropzone";
import { PROCESSING_STAGES, StageStepper } from "@/components/molecules/StageStepper";
import { CustomSchemaBuilder } from "@/components/organisms/CustomSchemaBuilder";
import { PdfWorkbench } from "@/components/organisms/PdfWorkbench";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Select } from "@/components/atoms/Select";
import { Spinner } from "@/components/atoms/Spinner";
import { DocTypeBadge } from "@/components/molecules/DocTypeBadge";
import { cn } from "@/lib/utils";

interface SampleCardSpec {
  preset: SamplePresetKey;
  title: string;
  fileName: string;
  subtitle: string;
  badge: string;
  badgeTone: "accent" | "warning" | "cyan" | "neutral";
  icon: React.ReactNode;
  primary?: boolean;
}

const SAMPLE_CARDS: SampleCardSpec[] = [
  {
    preset: "invoice",
    title: "GST Tax Invoice",
    fileName: "Sharma_Traders_INV-2026-0418.pdf",
    subtitle: "Sharma Traders (MP 23) · GSTIN 23AAKCS4821F1ZJ, HSN lines & ₹1,24,500 total",
    badge: "Auto-Validates",
    badgeTone: "accent",
    icon: <Receipt className="h-5 w-5" />,
    primary: true,
  },
  {
    preset: "kyc",
    title: "KYC / Masked ID",
    fileName: "Aadhaar_KYC_Priya_Deshmukh.jpg",
    subtitle: "Priya Deshmukh · UIDAI masked ID + PAN + address (flags Needs Review)",
    badge: "Flags Review",
    badgeTone: "warning",
    icon: <ShieldCheck className="h-5 w-5" />,
    primary: true,
  },
  {
    preset: "po",
    title: "Purchase Order",
    fileName: "Mehta_Logistics_PO-2026-9845.pdf",
    subtitle: "Mehta Logistics (MH 27) · GSTIN 27AABCM9124K1Z9, PO-2026-9845 & ₹2,26,000",
    badge: "PO Schema",
    badgeTone: "cyan",
    icon: <FileSpreadsheet className="h-5 w-5" />,
    primary: true,
  },
  {
    preset: "bank_statement",
    title: "Bank Statement",
    fileName: "ICICI_Bank_Verma_Textiles_Dec2026.pdf",
    subtitle: "Verma Textiles India · Surat ICICI ledger reconciliation (₹14,44,000 closing)",
    badge: "Ledger OCR",
    badgeTone: "neutral",
    icon: <Landmark className="h-5 w-5" />,
  },
  {
    preset: "challan",
    title: "Delivery Challan",
    fileName: "Deshmukh_Agro_DC-2026-4419.png",
    subtitle: "Deshmukh Agro Logistics (MH) · DC-2026-4419, MH-12-TR-7845 & ₹78,000",
    badge: "Logistics",
    badgeTone: "cyan",
    icon: <Truck className="h-5 w-5" />,
  },
  {
    preset: "form",
    title: "Loan Application Form",
    fileName: "Bansal_Castings_MSME_Loan_Form.pdf",
    subtitle: "Bansal Precision Castings (GJ) · Udyam, PAN AABFB6291R & ₹18,00,000",
    badge: "Form Extract",
    badgeTone: "neutral",
    icon: <FileText className="h-5 w-5" />,
  },
];

interface BatchQueueItem {
  id: string;
  fileName: string;
  sizeLabel: string;
  status: "queued" | "scanning" | "done" | "error";
  record?: DocumentRecord;
}

function UploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    processUpload,
    customSchemas,
    ocrLanguage,
    setOcrLanguage,
    saveCustomSchema,
    deleteCustomSchema,
    pushToast,
  } = useDemoStore();

  const selectedPreset = searchParams.get("sample") as SamplePresetKey | null;
  const [workspaceTab, setWorkspaceTab] = useState<"extract" | "pdf-studio">("extract");
  const [selectedSchemaId, setSelectedSchemaId] = useState<string | null>(null);
  const [processingFile, setProcessingFile] = useState<string | null>(null);
  const [stageIndex, setStageIndex] = useState(0);
  const [batchItems, setBatchItems] = useState<BatchQueueItem[]>([]);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const activeCustomSchema =
    customSchemas.find((s) => s.id === selectedSchemaId) ?? undefined;

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0 || processingFile) return;

    // Multi-file Batch Mode
    if (files.length > 1) {
      const queue: BatchQueueItem[] = files.map((f, idx) => ({
        id: `batch-${Date.now()}-${idx}`,
        fileName: f.name,
        sizeLabel: formatFileSize(f.size || 240 * 1024),
        status: "queued",
      }));
      setBatchItems(queue);

      let completedCount = 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const qId = queue[i].id;
        setBatchItems((prev) =>
          prev.map((item) => (item.id === qId ? { ...item, status: "scanning" } : item))
        );

        try {
          const scan = await scanBrowserFile(file, ocrLanguage);
          const created = processUpload({
            fileName: file.name,
            fileSizeLabel: queue[i].sizeLabel,
            scannedRawText: scan.rawText,
            scannedLines: scan.lines,
            previewImageUrl: scan.previewImageUrl,
            extractionSource: scan.extractionSource,
            pageCount: scan.pageCount,
            scanSeconds: scan.scanSeconds,
            forensics: scan.forensics,
            decodedCodes: scan.decodedCodes,
            customSchema: activeCustomSchema,
            ocrLanguage,
            silentToast: true,
          });
          completedCount++;
          setBatchItems((prev) =>
            prev.map((item) =>
              item.id === qId ? { ...item, status: "done", record: created } : item
            )
          );
        } catch {
          setBatchItems((prev) =>
            prev.map((item) => (item.id === qId ? { ...item, status: "error" } : item))
          );
        }
      }

      pushToast({
        title: `Batch complete: ${completedCount}/${files.length} files extracted`,
        description: "All parsed records added to your Document Register.",
        variant: "success",
      });
      return;
    }

    // Single-file Mode
    const file = files[0];
    const fileSizeLabel = formatFileSize(file.size || 320 * 1024);
    clearTimers();
    setBatchItems([]);
    setProcessingFile(file.name);
    setStageIndex(0);

    const scanPromise: Promise<BrowserScanResult | null> = scanBrowserFile(
      file,
      ocrLanguage
    ).catch(() => null);

    const minStageDelay = 500;
    const t1 = window.setTimeout(() => setStageIndex(1), minStageDelay);
    const t2 = window.setTimeout(() => setStageIndex(2), minStageDelay * 2);
    timersRef.current.push(t1, t2);

    const [scanResult] = await Promise.all([
      scanPromise,
      new Promise<void>((resolve) =>
        window.setTimeout(resolve, minStageDelay * 2 + 200)
      ),
    ]);

    setStageIndex(3);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 440));
    setStageIndex(4);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 440));
    setStageIndex(PROCESSING_STAGES.length);

    const created = processUpload({
      fileName: file.name,
      fileSizeLabel,
      scannedRawText: scanResult?.rawText,
      scannedLines: scanResult?.lines,
      previewImageUrl: scanResult?.previewImageUrl,
      extractionSource: scanResult?.extractionSource,
      pageCount: scanResult?.pageCount,
      scanSeconds: scanResult?.scanSeconds,
      forensics: scanResult?.forensics,
      decodedCodes: scanResult?.decodedCodes,
      customSchema: activeCustomSchema,
      ocrLanguage,
    });
    router.push(`/documents/${created.id}`);
  };

  const startSampleSimulation = (params: {
    fileName: string;
    fileSizeLabel?: string;
    samplePreset: SamplePresetKey;
  }) => {
    if (processingFile) return;
    clearTimers();
    setBatchItems([]);
    setProcessingFile(params.fileName);
    setStageIndex(0);

    const stageDuration = 650;
    PROCESSING_STAGES.forEach((_, idx) => {
      if (idx === 0) return;
      const t = window.setTimeout(() => {
        setStageIndex(idx);
      }, idx * stageDuration);
      timersRef.current.push(t);
    });

    const finishTimer = window.setTimeout(() => {
      setStageIndex(PROCESSING_STAGES.length);
      const created = processUpload(params);
      router.push(`/documents/${created.id}`);
    }, PROCESSING_STAGES.length * stageDuration + 250);
    timersRef.current.push(finishTimer);
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Universal Ingestion Studio"
        title="Upload &"
        italicWord="Extract"
        subtitle="Scan PDFs, Word (.docx), Excel (.xlsx), Emails (.eml), or Hindi/Regional images in batch — or split & merge multi-document PDFs."
        actionSlot={
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-muted shrink-0" />
            <Select
              aria-label="OCR Language"
              value={ocrLanguage}
              onChange={(e) => {
                setOcrLanguage(e.target.value as OcrLanguageCode);
                pushToast({
                  title: "OCR language updated",
                  description: `Next image or scanned PDF will use ${e.target.value}.`,
                  variant: "info",
                });
              }}
              options={OCR_LANGUAGE_OPTIONS}
            />
          </div>
        }
      />

      {/* Top Mode Switcher */}
      <div className="mb-6 inline-flex rounded-[12px] border border-border bg-surface p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setWorkspaceTab("extract")}
          className={cn(
            "inline-flex items-center gap-2 rounded-[9px] px-4 py-2 text-xs font-medium cursor-pointer transition-colors",
            workspaceTab === "extract"
              ? "bg-ink text-white"
              : "text-muted hover:text-ink"
          )}
        >
          <UploadCloud className="h-3.5 w-3.5" />
          Scan &amp; Batch Extract
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab("pdf-studio")}
          className={cn(
            "inline-flex items-center gap-2 rounded-[9px] px-4 py-2 text-xs font-medium cursor-pointer transition-colors",
            workspaceTab === "pdf-studio"
              ? "bg-ink text-white"
              : "text-muted hover:text-ink"
          )}
        >
          <Scissors className="h-3.5 w-3.5" />
          Split / Merge PDF Studio
        </button>
      </div>

      {workspaceTab === "pdf-studio" ? (
        <PdfWorkbench />
      ) : processingFile ? (
        <div className="py-6">
          <StageStepper currentStageIndex={stageIndex} fileName={processingFile} />
        </div>
      ) : (
        <div className="space-y-8">
          <UploadDropzone onFilesSelected={handleFilesSelected} />

          {/* Live Multi-File Batch Queue */}
          {batchItems.length > 0 && (
            <div className="rounded-[var(--sd-radius-card)] border border-border bg-surface p-5 shadow-[var(--sd-shadow-card)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    Batch Ingestion Queue ({batchItems.filter((b) => b.status === "done").length}/{batchItems.length} completed)
                  </h3>
                  <p className="text-xs text-muted">
                    Click any extracted document below to inspect fields, confidence bars &amp; JSON.
                  </p>
                </div>
                <Link href="/documents">
                  <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Open Register
                  </Button>
                </Link>
              </div>

              <div className="space-y-2">
                {batchItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[12px] border border-border bg-surface-subtle px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.status === "scanning" ? (
                        <Spinner size="sm" />
                      ) : item.status === "done" ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-success shrink-0" />
                      ) : (
                        <span className="h-2.5 w-2.5 rounded-full bg-border-strong shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">
                          {item.fileName}
                        </p>
                        <p className="text-xs text-muted">
                          {item.record
                            ? `${item.record.summaryEntity}${item.record.summaryAmount ? ` · ${item.record.summaryAmount}` : ""} · ${item.record.confidence}% conf`
                            : item.status === "scanning"
                            ? "Parsing file contents..."
                            : item.sizeLabel}
                        </p>
                      </div>
                    </div>

                    {item.record ? (
                      <div className="flex items-center gap-2.5 shrink-0">
                        <DocTypeBadge type={item.record.type} />
                        <Link href={`/documents/${item.record.id}`}>
                          <Button variant="primary" size="sm">
                            Inspect
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <Badge tone="neutral">{item.status}</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Custom Schema Builder ("Extract Anything") */}
          <CustomSchemaBuilder
            schemas={customSchemas}
            selectedSchemaId={selectedSchemaId}
            onSelectSchema={setSelectedSchemaId}
            onSaveSchema={saveCustomSchema}
            onDeleteSchema={deleteCustomSchema}
          />

          {/* Built-in Indian Sample Presets */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Try a sample document (zero file needed)
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Click any sample card to launch the 5-stage extraction pipeline immediately.
                </p>
              </div>
              {selectedPreset && (
                <Badge tone="accent">Preselected: {selectedPreset.toUpperCase()}</Badge>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SAMPLE_CARDS.map((card) => {
                const isSelected = selectedPreset === card.preset;
                return (
                  <div
                    key={card.preset}
                    className={cn(
                      "rounded-[var(--sd-radius-card)] bg-surface border p-5 flex flex-col justify-between gap-4 transition-all duration-200 shadow-[var(--sd-shadow-card)] hover:shadow-[var(--sd-shadow-card-hover)]",
                      isSelected
                        ? "border-accent ring-2 ring-accent/20"
                        : "border-border hover:border-border-strong"
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="h-10 w-10 rounded-[12px] bg-accent-tint border border-accent-tint-border text-accent flex items-center justify-center">
                          {card.icon}
                        </span>
                        <Badge tone={card.badgeTone} dot={false}>
                          {card.badge}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-semibold text-ink">{card.title}</h3>
                      <p className="mt-1 text-xs text-muted leading-relaxed">
                        {card.subtitle}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-muted-light truncate">
                        {card.fileName}
                      </span>
                      <Button
                        variant={isSelected || card.primary ? "primary" : "secondary"}
                        size="sm"
                        onClick={() =>
                          startSampleSimulation({
                            fileName: card.fileName,
                            fileSizeLabel: "368 KB",
                            samplePreset: card.preset,
                          })
                        }
                        className="shrink-0"
                      >
                        Process Sample
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function UploadPage() {
  return (
    <Suspense fallback={null}>
      <UploadContent />
    </Suspense>
  );
}
