"use client";

import {
  BoundingBoxHint,
  DecodedCodePayload,
  DocumentForensics,
  ExtractionSource,
  OcrLanguageCode,
} from "./types";
import { tokens } from "./tokens";
import {
  analyzeCanvasQuality,
  analyzePdfBytesForensics,
  computeFileSha256,
  scanCanvasCodes,
} from "./forensics";

// Browser-only universal scanner supporting PDF, Images (multi-lang OCR), DOCX, XLSX/CSV, EML, HTML, Text, QR/Barcode & Forensics.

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
  ocrLanguage?: OcrLanguageCode;
  forensics?: DocumentForensics;
  decodedCodes?: DecodedCodePayload[];
}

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
  ocrLanguage: OcrLanguageCode = "eng",
  timeoutMs = 20000
): Promise<{ text: string; lines: ScannedLine[] } | null> {
  try {
    const { createWorker } = await import("tesseract.js");
    const workerPromise = (async () => {
      const worker = await createWorker(ocrLanguage);
      try {
        const result = await worker.recognize(canvas);
        const text = result.data.text ?? "";
        const w = canvas.width || 1;
        const h = canvas.height || 1;
        const ocrLines: ScannedLine[] = [];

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

async function scanPdfFile(
  file: File,
  ocrLanguage: OcrLanguageCode,
  sha256?: string
): Promise<BrowserScanResult> {
  const started = performance.now();
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const pdfMetaForensics = analyzePdfBytesForensics(arrayBuffer);

  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const pagesToRead = Math.min(pageCount, 8);
  const allLines: ScannedLine[] = [];
  let previewImageUrl: string | undefined;
  let page1Canvas: HTMLCanvasElement | undefined;

  for (let p = 1; p <= pagesToRead; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.5 });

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
  let decodedCodes: DecodedCodePayload[] = [];
  let quality: { sharpnessScore: number; brightnessScore: number } | undefined;

  if (page1Canvas) {
    quality = analyzeCanvasQuality(page1Canvas);
    decodedCodes = await scanCanvasCodes(page1Canvas);
  }

  if (rawText.trim().length < 30 && page1Canvas) {
    const ocr = await runTesseractWithTimeout(page1Canvas, ocrLanguage, 20000);
    if (ocr && ocr.text.trim().length >= 15) {
      rawText = ocr.text;
      allLines.splice(0, allLines.length, ...ocr.lines);
      extractionSource = "Real OCR Scan";
    }
  }

  const forensics: DocumentForensics = {
    sha256,
    ...pdfMetaForensics,
    ...(quality ?? {}),
  };

  return {
    rawText,
    lines: allLines,
    previewImageUrl,
    pageCount,
    extractionSource,
    ocrLanguage,
    forensics,
    decodedCodes: decodedCodes.length > 0 ? decodedCodes : undefined,
    scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
  };
}

async function scanImageFile(
  file: File,
  ocrLanguage: OcrLanguageCode,
  sha256?: string
): Promise<BrowserScanResult> {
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

  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  const previewImageUrl = canvasToCompactJpeg(canvas, 760);
  const quality = analyzeCanvasQuality(canvas);
  const decodedCodes = await scanCanvasCodes(canvas);
  const ocr = await runTesseractWithTimeout(canvas, ocrLanguage, 20000);

  const tamperFlags: string[] = [];
  if (quality.sharpnessScore < 28) {
    tamperFlags.push(
      `Low scan sharpness (${quality.sharpnessScore}/100) — text blur may reduce OCR certainty.`
    );
  }

  return {
    rawText: ocr?.text ?? "",
    lines: ocr?.lines ?? [],
    previewImageUrl,
    pageCount: 1,
    extractionSource:
      ocr && ocr.text.trim().length >= 15 ? "Real OCR Scan" : "Simulated Sample",
    ocrLanguage,
    forensics: {
      sha256,
      tamperingRisk: "Low",
      tamperFlags,
      sharpnessScore: quality.sharpnessScore,
      brightnessScore: quality.brightnessScore,
    },
    decodedCodes: decodedCodes.length > 0 ? decodedCodes : undefined,
    scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
  };
}

async function scanDocxFile(file: File, sha256?: string): Promise<BrowserScanResult> {
  const started = performance.now();
  const mammoth = await import("mammoth");
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const rawText = (result.value ?? "").trim();
  const lines: ScannedLine[] = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((text, idx) => ({
      text,
      page: 1,
      box: { x: 6, y: Math.min(90, 12 + idx * 4.5), w: 86, h: 4 },
    }));

  return {
    rawText,
    lines,
    pageCount: Math.max(1, Math.ceil(lines.length / 38)),
    extractionSource: "Real DOCX Parse",
    forensics: { sha256, tamperingRisk: "Low", tamperFlags: [] },
    scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
  };
}

async function scanSpreadsheetFile(
  file: File,
  sha256?: string
): Promise<BrowserScanResult> {
  const started = performance.now();
  const XLSX = await import("xlsx");
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: "array" });

  const sheetTexts: string[] = [];
  const allLines: ScannedLine[] = [];

  workbook.SheetNames.slice(0, 5).forEach((sheetName, sheetIdx) => {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) return;
    const rows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
      header: 1,
      raw: false,
    });
    sheetTexts.push(`--- Sheet: ${sheetName} ---`);
    allLines.push({ text: `Sheet: ${sheetName}`, page: sheetIdx + 1 });

    rows.slice(0, 120).forEach((row) => {
      const cells = row
        .map((c) => (c === null || c === undefined ? "" : String(c).trim()))
        .filter(Boolean);
      if (cells.length === 0) return;
      const lineStr = cells.join("  |  ");
      sheetTexts.push(lineStr);
      allLines.push({ text: lineStr, page: sheetIdx + 1 });
    });
  });

  return {
    rawText: sheetTexts.join("\n"),
    lines: allLines,
    pageCount: Math.max(1, workbook.SheetNames.length),
    extractionSource: "Real XLSX Parse",
    forensics: { sha256, tamperingRisk: "Low", tamperFlags: [] },
    scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
  };
}

function parseEmailOrHtmlText(raw: string, isEmail: boolean): string {
  if (isEmail) {
    const splitIdx = raw.search(/\r?\n\r?\n/);
    const headerBlock = splitIdx >= 0 ? raw.slice(0, splitIdx) : "";
    const bodyBlock = splitIdx >= 0 ? raw.slice(splitIdx + 2) : raw;

    const keptHeaders = headerBlock
      .split(/\r?\n/)
      .filter((l) => /^(From|To|Subject|Date):/i.test(l.trim()));

    const cleanedBody = bodyBlock
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    return [...keptHeaders, "", cleanedBody].filter(Boolean).join("\n");
  }

  return raw
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/(p|div|tr|li|h[1-6]|br)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

export async function scanBrowserFile(
  file: File,
  ocrLanguage: OcrLanguageCode = "eng"
): Promise<BrowserScanResult> {
  const lower = file.name.toLowerCase();
  const sha256 = await computeFileSha256(await file.arrayBuffer());

  if (
    lower.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return scanDocxFile(file, sha256);
  }

  if (
    /\.(xlsx|xls|ods)$/i.test(lower) ||
    file.type.includes("spreadsheet") ||
    file.type.includes("excel")
  ) {
    return scanSpreadsheetFile(file, sha256);
  }

  if (lower.endsWith(".eml") || lower.endsWith(".html") || lower.endsWith(".htm")) {
    const started = performance.now();
    const raw = await file.text();
    const isEml = lower.endsWith(".eml");
    const rawText = parseEmailOrHtmlText(raw, isEml);
    const lines: ScannedLine[] = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((text, idx) => ({
        text,
        page: 1,
        box: { x: 6, y: Math.min(90, 12 + idx * 4.5), w: 86, h: 4 },
      }));
    return {
      rawText,
      lines,
      pageCount: 1,
      extractionSource: isEml ? "Real Email Parse" : "Real Text Parse",
      forensics: { sha256, tamperingRisk: "Low", tamperFlags: [] },
      scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
    };
  }

  if (
    file.type.startsWith("text/") ||
    /\.(txt|csv|json|md|xml|log)$/i.test(lower)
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
      forensics: { sha256, tamperingRisk: "Low", tamperFlags: [] },
      scanSeconds: Number(((performance.now() - started) / 1000).toFixed(2)),
    };
  }

  if (file.type === "application/pdf" || lower.endsWith(".pdf")) {
    return scanPdfFile(file, ocrLanguage, sha256);
  }

  if (
    file.type.startsWith("image/") ||
    /\.(png|jpe?g|webp|bmp)$/i.test(lower)
  ) {
    return scanImageFile(file, ocrLanguage, sha256);
  }

  return {
    rawText: "",
    lines: [],
    pageCount: 1,
    extractionSource: "Simulated Sample",
    forensics: { sha256, tamperingRisk: "Low", tamperFlags: [] },
    scanSeconds: 0.4,
  };
}
