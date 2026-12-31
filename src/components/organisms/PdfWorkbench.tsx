"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Combine,
  Download,
  FilePlus2,
  Scissors,
  Trash2,
} from "lucide-react";
import {
  InspectedPdfPage,
  inspectPdfPages,
  mergePdfFiles,
  splitPdfByRanges,
  triggerFileDownload,
} from "@/lib/pdfTools";
import { scanBrowserFile } from "@/lib/fileScanner";
import { useDemoStore } from "@/context/DemoStoreContext";
import { DocumentRecord } from "@/lib/types";
import { Button } from "@/components/atoms/Button";
import { IconButton } from "@/components/atoms/IconButton";
import { Spinner } from "@/components/atoms/Spinner";
import { Badge } from "@/components/atoms/Badge";
import { DocTypeBadge } from "@/components/molecules/DocTypeBadge";
import { cn } from "@/lib/utils";
import { formatFileSize } from "@/components/molecules/UploadDropzone";

export function PdfWorkbench() {
  const router = useRouter();
  const { processUpload, ocrLanguage, pushToast } = useDemoStore();
  const [mode, setMode] = useState<"split" | "merge">("split");

  // Split state
  const splitInputRef = useRef<HTMLInputElement>(null);
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [pages, setPages] = useState<InspectedPdfPage[]>([]);
  const [cutAfterPages, setCutAfterPages] = useState<number[]>([]);
  const [inspecting, setInspecting] = useState(false);
  const [splittingBusy, setSplittingBusy] = useState(false);
  const [splitResults, setSplitResults] = useState<DocumentRecord[]>([]);

  // Merge state
  const mergeInputRef = useRef<HTMLInputElement>(null);
  const [mergeQueue, setMergeQueue] = useState<File[]>([]);
  const [mergingBusy, setMergingBusy] = useState(false);

  const handleLoadPdfToSplit = async (file: File) => {
    setSplitFile(file);
    setSplitResults([]);
    setInspecting(true);
    try {
      const inspected = await inspectPdfPages(file);
      setPages(inspected);
      // Pre-place split cuts right before detected document boundaries
      const autoCuts = inspected
        .filter((p) => p.likelyBoundaryBefore)
        .map((p) => p.pageNumber - 1);
      setCutAfterPages(autoCuts);
      pushToast({
        title: `Analyzed ${inspected.length} PDF page(s)`,
        description:
          autoCuts.length > 0
            ? `Auto-detected ${autoCuts.length + 1} likely document sections.`
            : "Toggle cuts between pages to split into child documents.",
        variant: "info",
      });
    } catch {
      pushToast({
        title: "Could not read PDF structure",
        description: "Please ensure the file is a valid unencrypted PDF.",
        variant: "danger",
      });
    } finally {
      setInspecting(false);
    }
  };

  const toggleCutAfter = (pageNum: number) => {
    setCutAfterPages((prev) =>
      prev.includes(pageNum)
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b)
    );
  };

  const buildRanges = (): { label: string; pages: number[] }[] => {
    if (pages.length === 0) return [];
    const cuts = new Set(cutAfterPages);
    const groups: { label: string; pages: number[] }[] = [];
    let current: number[] = [];

    for (const p of pages) {
      current.push(p.pageNumber);
      if (cuts.has(p.pageNumber) || p.pageNumber === pages.length) {
        const firstPage = pages.find((x) => x.pageNumber === current[0]);
        groups.push({
          label: firstPage?.detectedType ?? `Part ${groups.length + 1}`,
          pages: [...current],
        });
        current = [];
      }
    }
    return groups;
  };

  const handleRunSplit = async (extractToRegister: boolean) => {
    if (!splitFile || pages.length === 0) return;
    setSplittingBusy(true);
    try {
      const ranges = buildRanges();
      const children = await splitPdfByRanges(splitFile, ranges);

      if (!extractToRegister) {
        children.forEach((child) => triggerFileDownload(child.file));
        pushToast({
          title: `Downloaded ${children.length} split PDF file(s)`,
          variant: "success",
        });
        return;
      }

      const createdDocs: DocumentRecord[] = [];
      for (const child of children) {
        const scan = await scanBrowserFile(child.file, ocrLanguage);
        const doc = processUpload({
          fileName: child.file.name,
          fileSizeLabel: formatFileSize(child.file.size),
          scannedRawText: scan.rawText,
          scannedLines: scan.lines,
          previewImageUrl: scan.previewImageUrl,
          extractionSource: scan.extractionSource,
          pageCount: scan.pageCount,
          scanSeconds: scan.scanSeconds,
          forensics: scan.forensics,
          decodedCodes: scan.decodedCodes,
          ocrLanguage,
          silentToast: true,
        });
        createdDocs.push(doc);
      }
      setSplitResults(createdDocs);
      pushToast({
        title: `Split & extracted ${createdDocs.length} child document(s)`,
        description: "All extracted records saved to your Document Register.",
        variant: "success",
      });
    } finally {
      setSplittingBusy(false);
    }
  };

  const handleMergeMove = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= mergeQueue.length) return;
    setMergeQueue((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleRunMerge = async (andScan: boolean) => {
    if (mergeQueue.length < 2) return;
    setMergingBusy(true);
    try {
      const merged = await mergePdfFiles(mergeQueue);
      if (!andScan) {
        triggerFileDownload(merged);
        pushToast({
          title: `Merged ${mergeQueue.length} PDFs`,
          description: `Downloaded ${merged.name}`,
          variant: "success",
        });
        return;
      }
      const scan = await scanBrowserFile(merged, ocrLanguage);
      const doc = processUpload({
        fileName: merged.name,
        fileSizeLabel: formatFileSize(merged.size),
        scannedRawText: scan.rawText,
        scannedLines: scan.lines,
        previewImageUrl: scan.previewImageUrl,
        extractionSource: scan.extractionSource,
        pageCount: scan.pageCount,
        scanSeconds: scan.scanSeconds,
        forensics: scan.forensics,
        decodedCodes: scan.decodedCodes,
        ocrLanguage,
      });
      router.push(`/documents/${doc.id}`);
    } catch {
      pushToast({
        title: "Merge failed",
        description: "Please verify all queued PDF files are unencrypted.",
        variant: "danger",
      });
    } finally {
      setMergingBusy(false);
    }
  };

  const rangesPreview = buildRanges();

  return (
    <div className="space-y-6">
      {/* Sub-mode Toggle */}
      <div className="inline-flex rounded-[12px] border border-border bg-surface p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setMode("split")}
          className={cn(
            "inline-flex items-center gap-2 rounded-[9px] px-4 py-2 text-xs font-medium cursor-pointer transition-colors",
            mode === "split" ? "bg-ink text-white" : "text-muted hover:text-ink"
          )}
        >
          <Scissors className="h-3.5 w-3.5" />
          Auto-Split Multi-Doc PDF
        </button>
        <button
          type="button"
          onClick={() => setMode("merge")}
          className={cn(
            "inline-flex items-center gap-2 rounded-[9px] px-4 py-2 text-xs font-medium cursor-pointer transition-colors",
            mode === "merge" ? "bg-ink text-white" : "text-muted hover:text-ink"
          )}
        >
          <Combine className="h-3.5 w-3.5" />
          Merge Multiple PDFs
        </button>
      </div>

      {mode === "split" ? (
        <div className="rounded-[var(--sd-radius-card)] border border-border bg-surface p-6 shadow-[var(--sd-shadow-card)] space-y-5">
          <input
            ref={splitInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleLoadPdfToSplit(f);
              e.target.value = "";
            }}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h3 className="text-base font-semibold text-ink">
                Multi-Document PDF Boundary Splitter
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Upload a combined PDF packet (e.g., Invoice + PO + Challan). Click scissors between pages to adjust split boundaries.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => splitInputRef.current?.click()}
              leftIcon={<FilePlus2 className="h-4 w-4" />}
            >
              {splitFile ? "Choose Another PDF" : "Select Multi-Page PDF"}
            </Button>
          </div>

          {inspecting && (
            <div className="py-10 flex items-center justify-center gap-3 text-sm text-muted">
              <Spinner size="md" />
              <span>Rendering page thumbnails &amp; detecting document boundaries...</span>
            </div>
          )}

          {!inspecting && pages.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-surface-subtle border border-border px-4 py-3">
                <div className="text-xs text-ink-secondary">
                  <strong className="text-ink">{splitFile?.name}</strong> · {pages.length} pages →{" "}
                  <strong className="text-accent font-mono">{rangesPreview.length}</strong> output document(s)
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={splittingBusy}
                    onClick={() => handleRunSplit(false)}
                    leftIcon={<Download className="h-3.5 w-3.5" />}
                  >
                    Download Split PDFs
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={splittingBusy}
                    onClick={() => handleRunSplit(true)}
                    leftIcon={<Scissors className="h-3.5 w-3.5" />}
                  >
                    Split &amp; Extract All ({rangesPreview.length})
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {pages.map((p, idx) => {
                  const hasCutAfter = cutAfterPages.includes(p.pageNumber);
                  return (
                    <div
                      key={p.pageNumber}
                      className="rounded-[14px] border border-border bg-surface-subtle p-3 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-ink">
                            Page {p.pageNumber}
                          </span>
                          <DocTypeBadge type={p.detectedType} />
                        </div>

                        {p.thumbnailUrl && (
                          <div className="rounded-[8px] border border-border bg-surface overflow-hidden aspect-[1/1.3]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.thumbnailUrl}
                              alt={`Page ${p.pageNumber} thumbnail`}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}

                        <p className="text-[11px] text-muted line-clamp-2 font-mono">
                          {p.snippet}
                        </p>
                      </div>

                      {idx < pages.length - 1 && (
                        <button
                          type="button"
                          onClick={() => toggleCutAfter(p.pageNumber)}
                          className={cn(
                            "w-full rounded-[8px] border py-1.5 px-2.5 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                            hasCutAfter
                              ? "border-accent bg-accent-tint text-accent-hover"
                              : "border-border bg-surface text-muted hover:text-ink"
                          )}
                        >
                          <Scissors className="h-3 w-3" />
                          {hasCutAfter
                            ? `Split cut after Page ${p.pageNumber}`
                            : `Cut after Page ${p.pageNumber}`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {splitResults.length > 0 && (
            <div className="rounded-[14px] border border-success-border bg-success-tint/35 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-success-ink">
                Extracted Child Documents ({splitResults.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {splitResults.map((doc) => (
                  <Link
                    key={doc.id}
                    href={`/documents/${doc.id}`}
                    className="rounded-[10px] border border-border bg-surface px-3.5 py-2.5 flex items-center justify-between gap-2 hover:border-accent transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {doc.fileName}
                      </p>
                      <p className="text-[11px] text-muted truncate">
                        {doc.summaryEntity}
                        {doc.summaryAmount ? ` · ${doc.summaryAmount}` : ""}
                      </p>
                    </div>
                    <Badge tone="accent">{doc.type}</Badge>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* MERGE MODE */
        <div className="rounded-[var(--sd-radius-card)] border border-border bg-surface p-6 shadow-[var(--sd-shadow-card)] space-y-5">
          <input
            ref={mergeInputRef}
            type="file"
            multiple
            accept=".pdf,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const incoming = e.target.files ? Array.from(e.target.files) : [];
              if (incoming.length > 0) {
                setMergeQueue((prev) => [...prev, ...incoming]);
              }
              e.target.value = "";
            }}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h3 className="text-base font-semibold text-ink">
                PDF Document Bundler &amp; Merger
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Combine multiple invoices, annexures, or KYC PDFs in order, then download or scan immediately.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => mergeInputRef.current?.click()}
              leftIcon={<FilePlus2 className="h-4 w-4" />}
            >
              Add PDF Files
            </Button>
          </div>

          {mergeQueue.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              Add 2 or more PDF files to reorder and merge them in your browser.
            </p>
          ) : (
            <div className="space-y-3">
              {mergeQueue.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-surface-subtle px-4 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono text-muted w-6">
                      {idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        {file.name}
                      </p>
                      <p className="text-[11px] font-mono text-muted">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <IconButton
                      aria-label="Move up"
                      size="sm"
                      disabled={idx === 0}
                      onClick={() => handleMergeMove(idx, -1)}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      aria-label="Move down"
                      size="sm"
                      disabled={idx === mergeQueue.length - 1}
                      onClick={() => handleMergeMove(idx, 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      aria-label="Remove PDF"
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        setMergeQueue((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>
              ))}

              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-end gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={mergeQueue.length < 2}
                  loading={mergingBusy}
                  onClick={() => handleRunMerge(false)}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  Merge &amp; Download PDF
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={mergeQueue.length < 2}
                  loading={mergingBusy}
                  onClick={() => handleRunMerge(true)}
                  leftIcon={<Combine className="h-3.5 w-3.5" />}
                >
                  Merge &amp; Extract Data
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
