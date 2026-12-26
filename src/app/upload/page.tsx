"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileSpreadsheet,
  FileText,
  Landmark,
  Receipt,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { scanBrowserFile, BrowserScanResult } from "@/lib/fileScanner";
import { SamplePresetKey } from "@/lib/types";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { UploadDropzone } from "@/components/molecules/UploadDropzone";
import { PROCESSING_STAGES, StageStepper } from "@/components/molecules/StageStepper";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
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
    fileName: "Sharma_Traders_Tax_Invoice_2026.pdf",
    subtitle: "Supplier GSTIN, HSN line items, CGST/SGST & grand total reconciliation",
    badge: "Auto-Validates",
    badgeTone: "accent",
    icon: <Receipt className="h-5 w-5" />,
    primary: true,
  },
  {
    preset: "kyc",
    title: "KYC / Masked ID",
    fileName: "Aadhaar_PAN_KYC_Applicant.jpg",
    subtitle: "UIDAI masked ID + PAN + address (deliberately flags Needs Review)",
    badge: "Flags Review",
    badgeTone: "warning",
    icon: <ShieldCheck className="h-5 w-5" />,
    primary: true,
  },
  {
    preset: "po",
    title: "Purchase Order",
    fileName: "Purchase_Order_Enterprise_2026.pdf",
    subtitle: "PO reference, vendor GSTIN, delivery date & Net 30 terms",
    badge: "PO Schema",
    badgeTone: "cyan",
    icon: <FileSpreadsheet className="h-5 w-5" />,
    primary: true,
  },
  {
    preset: "bank_statement",
    title: "Bank Statement",
    fileName: "Corporate_Bank_Statement_Dec2026.pdf",
    subtitle: "Opening & closing balance reconciliation with 5 ledger rows",
    badge: "Ledger OCR",
    badgeTone: "neutral",
    icon: <Landmark className="h-5 w-5" />,
  },
  {
    preset: "challan",
    title: "Delivery Challan",
    fileName: "Delivery_Challan_Dispatch_2026.png",
    subtitle: "Challan number, consignor, Indian RTO vehicle plate & goods value",
    badge: "Logistics",
    badgeTone: "cyan",
    icon: <Truck className="h-5 w-5" />,
  },
  {
    preset: "form",
    title: "Loan Application Form",
    fileName: "MSME_Equipment_Loan_Form.pdf",
    subtitle: "Udyam registration, entity PAN, facility type & sanctioned amount",
    badge: "Form Extract",
    badgeTone: "neutral",
    icon: <FileText className="h-5 w-5" />,
  },
];

function UploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { processUpload } = useDemoStore();

  const selectedPreset = searchParams.get("sample") as SamplePresetKey | null;
  const [processingFile, setProcessingFile] = useState<string | null>(null);
  const [stageIndex, setStageIndex] = useState(0);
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

  const handleRealFileUpload = async (
    fileName: string,
    fileSizeLabel: string,
    file: File
  ) => {
    if (processingFile) return;
    clearTimers();
    setProcessingFile(fileName);
    setStageIndex(0);

    // Kick off real browser PDF/OCR/text scan concurrently with stage UI
    const scanPromise: Promise<BrowserScanResult | null> = scanBrowserFile(file).catch(
      () => null
    );

    const minStageDelay = 520;
    const t1 = window.setTimeout(() => setStageIndex(1), minStageDelay);
    const t2 = window.setTimeout(() => setStageIndex(2), minStageDelay * 2);
    timersRef.current.push(t1, t2);

    const [scanResult] = await Promise.all([
      scanPromise,
      new Promise<void>((resolve) =>
        window.setTimeout(resolve, minStageDelay * 2 + 220)
      ),
    ]);

    setStageIndex(3);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 480));
    setStageIndex(4);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 480));
    setStageIndex(PROCESSING_STAGES.length);

    const created = processUpload({
      fileName,
      fileSizeLabel,
      scannedRawText: scanResult?.rawText,
      scannedLines: scanResult?.lines,
      previewImageUrl: scanResult?.previewImageUrl,
      extractionSource: scanResult?.extractionSource,
      pageCount: scanResult?.pageCount,
      scanSeconds: scanResult?.scanSeconds,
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
        eyebrow="Live Ingestion Pipeline"
        title="Upload &"
        italicWord="Extract"
        subtitle="Upload a real PDF/image/text document to scan its contents directly in your browser, or run one of our Indian sample presets."
      />

      {processingFile ? (
        <div className="py-6">
          <StageStepper currentStageIndex={stageIndex} fileName={processingFile} />
        </div>
      ) : (
        <div className="space-y-8">
          <UploadDropzone
            onFileSelected={(fileName, fileSizeLabel, file) =>
              handleRealFileUpload(fileName, fileSizeLabel, file)
            }
          />

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-accent" />
                  Try a sample document (zero file needed)
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Click any sample card to launch the 5-stage AI processing animation immediately.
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
