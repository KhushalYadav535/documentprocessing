"use client";

import { BoundingBoxHint, ExtractionSource } from "./types";
import { tokens } from "./tokens";

export interface ScannedLine {
  text: string;
  page: number;
  box?: BoundingBoxHint;
}

export interface BrowserScanResult {
  rawText: string;
  lines: ScannedLine[];
  previewImageUrl?: string;
  pageCount: number;
  extractionSource: ExtractionSource;
  scanSeconds: number;
}

// Browser-only client scanner supporting PDFs (pdfjs-dist), images (tesseract.js), and plain text.

function canvasToCompactJpeg(canvas: HTMLCanvasElement, maxWidth = 760): string | undefined {
  try {
    const scale = Math.min(1, maxWidth / canvas.width);
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(canvas.width * scale));
    out.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx = out.getContext("2d");
    if (!ctx) return undefined;
    ctx.fillStyle = tokens.colors.surface;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0, out.width, out.height);
    return out.toDataURL("image/jpeg", 0.72);
  } catch {
    return undefined;
  }
}

async function runTesseractWithTimeout(
  canvas: HTMLCanvasElement,
  timeoutMs = 14000
): Promise<{ text: string; lines: ScannedLine[] } | null> {
  try {
    const { createWorker } = await import("tesseract.js");
    const workerPromise = (async () => {
      const worker = await createWorker("eng");
      try {
        const result = await worker.recognize(canvas);
        const text = result.data.text ?? "";
        const w = canvas.width || 1;
        const h = canvas.height || 1;
        const ocrLines: ScannedLine[] = [];

        // Extract line text + bbox cleanly if blocks/lines exist
        const blocks = result.data.blocks ?? [];
        for (const block of blocks) {
          for (const para of block.paragraphs ?? []) {
            for (const line of para.lines ?? []) {
              const cleaned = line.text.trim();
              if (!cleaned) continue;
              const b = line.bbox;
              ocrLines.push({
                text: cleaned,
                page: 1,
                box: b
                  ? {
                      x: Math.max(0, Math.min(98, (b.x0 / w) * 100)),
                      y: Math.max(0, Math.min(98, (b.y0 / h) * 100)),
                      w: Math.max(4, Math.min(98, ((b.x1 - b.x0) / w) * 100)),
                      h: Math.max(2, Math.min(25, ((b.y1 - b.y0) / h) * 100)),
                    }
                  : undefined,
              });
            }
          }
        }

        if (ocrLines.length === 0 && text.trim()) {
          for (const l of text.split(/\r?\n/)) {
            if (l.trim()) ocrLines.push({ text: l.trim(), page: 1 });
          }
        }

        return { text, lines: ocrLines };
      } finally {
        await worker.terminate();
      }
    })();

    const timeoutPromise = new Promise<null>((resolve) =>
      window.setTimeout(() => resolve(null), timeoutMs)
    );
    return await Promise.race([workerPromise, timeoutPromise]);
  } catch {
    return null;
  }
}

async function scanPdfFile(file: File): Promise<BrowserScanResult> {
  const started = performance.now();
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const pagesToRead = Math.min(pageCount, 5);
  const allLines: ScannedLine[] = [];
  let previewImageUrl: string | undefined;
  let page1Canvas: HTMLCanvasElement | undefined;

  for (let p = 1; p <= pagesToRead; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.35 });

    if (p === 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        await page.render({ canvasContext: ctx, canvas, viewport }).promise;
        page1Canvas = canvas;
        previewImageUrl = canvasToCompactJpeg(canvas, 760);
      }
    }

    const content = await page.getTextContent();
    const rawItems = content.items.filter(
      (item): item is Extract<(typeof content.items)[number], { str: string }> =>
        "str" in item && "transform" in item && item.str.trim().length > 0
    );

    const baseViewport = page.getViewport({ scale: 1 });
    const pw = baseViewport.width || 600;
    const ph = baseViewport.height || 800;

    // Group items into horizontal lines using PDF y coordinate
    interface Bucket {
      yPdf: number;
      items: { str: string; x: number; y: number; w: number; h: number }[];
    }
    const buckets: Bucket[] = [];

    for (const item of rawItems) {
      const tx = item.transform[4];
      const ty = item.transform[5];
      const itemH = Math.max(8, item.height || Math.abs(item.transform[3]) || 10);
      const itemW = Math.max(4, item.width || item.str.length * 5);

      let bucket = buckets.find((b) => Math.abs(b.yPdf - ty) <= 4.5);
      if (!bucket) {
        bucket = { yPdf: ty, items: [] };
        buckets.push(bucket);
      }
      bucket.items.push({
        str: item.str,
        x: tx,
        y: ph - ty - itemH,
        w: itemW,
        h: itemH,
      });
    }

    // Sort top-to-bottom (higher yPdf first in PDF coords)
    buckets.sort((a, b) => b.yPdf - a.yPdf);

    for (const bucket of buckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      let lineText = "";
      let prevEnd = -Infinity;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      for (const seg of bucket.items) {
        const clean = seg.str.replace(/\s+/g, " ").trim();
        if (!clean) continue;
        if (prevEnd !== -Infinity) {
          const gap = seg.x - prevEnd;
          lineText += gap > 14 ? "  " : " ";
        }
        lineText += clean;
        prevEnd = seg.x + seg.w;
        minX = Math.min(minX, seg.x);
        minY = Math.min(minY, seg.y);
        maxX = Math.max(maxX, seg.x + seg.w);
        maxY = Math.max(maxY, seg.y + seg.h);
      }

      const trimmed = lineText.trim();
      if (!trimmed) continue;

      const box: BoundingBoxHint | undefined =
        p === 1 && minX < Infinity
          ? {
              x: Math.max(1, Math.min(96, (minX / pw) * 100 - 0.6)),
              y: Math.max(1, Math.min(96, (minY / ph) * 100 - 0.4)),
              w: Math.max(6, Math.min(96, ((maxX - minX) / pw) * 100 + 1.5)),
              h: Math.max(2.2, Math.min(18, ((maxY - minY) / ph) * 100 + 0.9)),
            }
          : undefined;

      allLines.push({ text: trimmed, page: p, box });
    }
  }

  let rawText = allLines.map((l) => l.text).join("\n");
  let extractionSource: ExtractionSource = "Real PDF Scan";

  // If scanned/image-only PDF (little or no selectable text), try browser OCR on page 1
  if (rawText.trim().length < 30 && page1Canvas) {
    const ocr = await runTesseractWithTimeout(page1Canvas, 15000);
    if (ocr && ocr.text.trim().length >= 20) {
      rawText = ocr.text;
      allLines.splice(0, allLines.length, ...ocr.lines);
      extractionSource = "Real OCR Scan";
    }
  }

  return {
    rawText,
    lines: allLines,
    previewImageUrl,
    pageCount,
    extractionSource,
    scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
  };
}

async function scanImageFile(file: File): Promise<BrowserScanResult> {
  const started = performance.now();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not decode image"));
    image.src = dataUrl;
  });

  const maxDim = 1100;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  const previewImageUrl = canvasToCompactJpeg(canvas, 760);
  const ocr = await runTesseractWithTimeout(canvas, 15000);

  return {
    rawText: ocr?.text ?? "",
    lines: ocr?.lines ?? [],
    previewImageUrl,
    pageCount: 1,
    extractionSource: ocr && ocr.text.trim().length >= 15 ? "Real OCR Scan" : "Simulated Sample",
    scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
  };
}

export async function scanBrowserFile(file: File): Promise<BrowserScanResult> {
  const lower = file.name.toLowerCase();

  // Plain text / structured text formats
  if (
    file.type.startsWith("text/") ||
    /\.(txt|csv|json|md|xml|log|eml)$/i.test(lower)
  ) {
    const started = performance.now();
    const rawText = await file.text();
    const lines: ScannedLine[] = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((text, idx) => ({
        text,
        page: 1,
        box: { x: 6, y: Math.min(90, 12 + idx * 5), w: 86, h: 4.5 },
      }));
    return {
      rawText,
      lines,
      pageCount: 1,
      extractionSource: "Real Text Parse",
      scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
    };
  }

  // PDF files
  if (file.type === "application/pdf" || lower.endsWith(".pdf")) {
    return scanPdfFile(file);
  }

  // Image files (PNG, JPG, WebP)
  if (
    file.type.startsWith("image/") ||
    /\.(png|jpe?g|webp|bmp)$/i.test(lower)
  ) {
    return scanImageFile(file);
  }

  return {
    rawText: "",
    lines: [],
    pageCount: 1,
    extractionSource: "Simulated Sample",
    scanSeconds: 0.4,
  };
}
