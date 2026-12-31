"use client";

import { DocumentType } from "./types";
import { classifyFromContent } from "./smartParser";
import { tokens } from "./tokens";

export interface InspectedPdfPage {
  pageNumber: number; // 1-indexed
  thumbnailUrl?: string;
  detectedType: DocumentType;
  snippet: string;
  likelyBoundaryBefore: boolean;
}

const NEW_DOC_HEADING_REGEX =
  /^(?:tax\s*invoice|invoice|purchase\s*order|delivery\s*challan|statement\s*of\s*account|bank\s*statement|government\s*of\s*india|aadhaar|non-disclosure|agreement|contract|curriculum\s*vitae|resume|laboratory\s*report|diagnostic\s*report)/i;

export async function inspectPdfPages(file: File): Promise<InspectedPdfPage[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const maxPages = Math.min(pdf.numPages, 24);
  const pages: InspectedPdfPage[] = [];

  for (let p = 1; p <= maxPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 0.48 });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext("2d");
    let thumbnailUrl: string | undefined;
    if (ctx) {
      ctx.fillStyle = tokens.colors.surface;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, canvas, viewport }).promise;
      thumbnailUrl = canvas.toDataURL("image/jpeg", 0.68);
    }

    const content = await page.getTextContent();
    const strings = content.items
      .filter((it): it is Extract<(typeof content.items)[number], { str: string }> => "str" in it)
      .map((it) => it.str.trim())
      .filter(Boolean);

    const pageText = strings.join(" ");
    const detectedType = classifyFromContent(pageText, file.name);
    const snippet = pageText.slice(0, 120) || `Page ${p} (Scanned image layer)`;
    const firstNonEmpty = strings[0] ?? "";

    const prevType = pages.length > 0 ? pages[pages.length - 1].detectedType : null;
    const likelyBoundaryBefore =
      p > 1 &&
      (detectedType !== prevType ||
        NEW_DOC_HEADING_REGEX.test(firstNonEmpty) ||
        /\bpage\s*1\s*(?:of|\/)\s*\d+/i.test(pageText.slice(0, 220)));

    pages.push({
      pageNumber: p,
      thumbnailUrl,
      detectedType,
      snippet,
      likelyBoundaryBefore,
    });
  }

  return pages;
}

export async function splitPdfByRanges(
  file: File,
  ranges: { label: string; pages: number[] }[]
): Promise<{ file: File; label: string; pageNumbers: number[] }[]> {
  const { PDFDocument } = await import("pdf-lib");
  const sourceBytes = await file.arrayBuffer();
  const sourcePdf = await PDFDocument.load(sourceBytes);
  const totalPages = sourcePdf.getPageCount();
  const baseName = file.name.replace(/\.pdf$/i, "");

  const outputs: { file: File; label: string; pageNumbers: number[] }[] = [];

  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    const zeroIndices = r.pages
      .map((p) => p - 1)
      .filter((idx) => idx >= 0 && idx < totalPages);
    if (zeroIndices.length === 0) continue;

    const childPdf = await PDFDocument.create();
    const copied = await childPdf.copyPages(sourcePdf, zeroIndices);
    copied.forEach((p) => childPdf.addPage(p));
    const bytes = await childPdf.save();

    const safeTag = r.label.replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 32);
    const childFileName = `${baseName}_part${i + 1}_${safeTag}.pdf`;
    const childFile = new File([new Uint8Array(bytes)], childFileName, {
      type: "application/pdf",
    });

    outputs.push({
      file: childFile,
      label: r.label,
      pageNumbers: r.pages,
    });
  }

  return outputs;
}

export async function mergePdfFiles(
  files: File[],
  outputName = `Merged_Bundle_${new Date().toISOString().slice(0, 10)}.pdf`
): Promise<File> {
  const { PDFDocument } = await import("pdf-lib");
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const doc = await PDFDocument.load(bytes);
    const indices = doc.getPageIndices();
    const copied = await mergedPdf.copyPages(doc, indices);
    copied.forEach((p) => mergedPdf.addPage(p));
  }

  const outBytes = await mergedPdf.save();
  return new File([new Uint8Array(outBytes)], outputName, {
    type: "application/pdf",
  });
}

export function triggerFileDownload(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.setAttribute("download", file.name);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
