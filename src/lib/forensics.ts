"use client";

import { DecodedCodePayload, DocumentForensics } from "./types";

/**
 * Pure client-side SHA-256 cryptographic digest via Web Crypto API.
 */
export async function computeFileSha256(buffer: ArrayBuffer): Promise<string | undefined> {
  try {
    if (typeof crypto === "undefined" || !crypto.subtle) return undefined;
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    const bytes = Array.from(new Uint8Array(hashBuffer));
    return bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return undefined;
  }
}

function parsePdfDateString(raw?: string): string | undefined {
  if (!raw) return undefined;
  // Format: D:YYYYMMDDHHmmSS...
  const m = raw.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/);
  if (!m) return raw.slice(0, 24);
  const hh = m[4] ?? "00";
  const mm = m[5] ?? "00";
  return `${m[1]}-${m[2]}-${m[3]} ${hh}:${mm}`;
}

function extractPdfInfoString(raw: string, key: string): string | undefined {
  const marker = new RegExp(`/${key}\\s*\\(`);
  const match = marker.exec(raw);
  if (!match) return undefined;

  let i = match.index + match[0].length;
  let depth = 1;
  let out = "";
  const maxLen = 240;

  while (i < raw.length && depth > 0 && out.length < maxLen) {
    const ch = raw[i];
    if (ch === "\\" && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === "(" || next === ")" || next === "\\") {
        out += next;
      } else if (next === "n" || next === "r" || next === "t") {
        out += " ";
      } else {
        out += next;
      }
      i += 2;
      continue;
    }
    if (ch === "(") depth++;
    if (ch === ")") {
      depth--;
      if (depth === 0) break;
    }
    out += ch;
    i++;
  }

  const cleaned = out.replace(/[^\x20-\x7E]/g, "").trim();
  return cleaned || undefined;
}

/**
 * Inspects PDF binary dictionary for /Producer, /Creator, dates, and %%EOF incremental revisions.
 */
export function analyzePdfBytesForensics(buffer: ArrayBuffer): Omit<
  DocumentForensics,
  "sha256" | "duplicateOfFileName" | "sharpnessScore" | "brightnessScore"
> {
  try {
    const decoder = new TextDecoder("latin1");
    const raw = decoder.decode(new Uint8Array(buffer));

    const eofMatches = raw.match(/%%EOF/g);
    const revisionCount = eofMatches ? eofMatches.length : 1;

    const producer = extractPdfInfoString(raw, "Producer") || "Unspecified";
    const creator = extractPdfInfoString(raw, "Creator") || "Unspecified";
    const creationDate = parsePdfDateString(extractPdfInfoString(raw, "CreationDate"));
    const modDate = parsePdfDateString(extractPdfInfoString(raw, "ModDate"));

    const tamperFlags: string[] = [];
    let tamperingRisk: "Low" | "Medium" | "High" = "Low";

    if (revisionCount > 1) {
      tamperFlags.push(
        `${revisionCount} incremental save revisions (%%EOF) detected — PDF was re-saved after initial creation.`
      );
      tamperingRisk = "Medium";
    }

    const combinedTool = `${producer} ${creator}`;
    if (/(photoshop|gimp|illustrator|coreldraw)/i.test(combinedTool)) {
      tamperFlags.push(
        `Image editing software detected in metadata (${producer !== "Unspecified" ? producer : creator}).`
      );
      tamperingRisk = "High";
    } else if (/(canva|figma|ilovepdf|smallpdf|sejda|pdfescape)/i.test(combinedTool)) {
      tamperFlags.push(
        `Consumer PDF editor/design tool detected (${producer !== "Unspecified" ? producer : creator}) — verify against issuer ERP.`
      );
      if (tamperingRisk === "Low") tamperingRisk = "Medium";
    }

    if (creationDate && modDate && modDate < creationDate) {
      tamperFlags.push(
        `Timeline anomaly: ModDate (${modDate}) precedes CreationDate (${creationDate}).`
      );
      tamperingRisk = "High";
    }

    return {
      producer,
      creator,
      creationDate,
      modDate,
      revisionCount,
      tamperingRisk,
      tamperFlags,
    };
  } catch {
    return {
      tamperingRisk: "Low",
      tamperFlags: [],
    };
  }
}

/**
 * Estimates image sharpness (Laplacian variance) and brightness (0-100) directly on canvas.
 */
export function analyzeCanvasQuality(canvas: HTMLCanvasElement): {
  sharpnessScore: number;
  brightnessScore: number;
} {
  try {
    const sampleW = Math.min(280, canvas.width);
    const sampleH = Math.max(1, Math.round((canvas.height / canvas.width) * sampleW));
    const tmp = document.createElement("canvas");
    tmp.width = sampleW;
    tmp.height = sampleH;
    const tCtx = tmp.getContext("2d");
    if (!tCtx) return { sharpnessScore: 80, brightnessScore: 80 };
    tCtx.drawImage(canvas, 0, 0, sampleW, sampleH);
    const { data } = tCtx.getImageData(0, 0, sampleW, sampleH);

    const gray = new Float32Array(sampleW * sampleH);
    let lumSum = 0;
    for (let i = 0; i < gray.length; i++) {
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      gray[i] = lum;
      lumSum += lum;
    }

    let lapSum = 0;
    let lapSqSum = 0;
    let count = 0;
    for (let y = 1; y < sampleH - 1; y++) {
      for (let x = 1; x < sampleW - 1; x++) {
        const idx = y * sampleW + x;
        const lap =
          gray[idx - sampleW] +
          gray[idx + sampleW] +
          gray[idx - 1] +
          gray[idx + 1] -
          4 * gray[idx];
        lapSum += lap;
        lapSqSum += lap * lap;
        count++;
      }
    }

    const meanLap = count > 0 ? lapSum / count : 0;
    const variance = count > 0 ? lapSqSum / count - meanLap * meanLap : 0;

    // Normalize variance into intuitive 0-100 sharpness score
    const sharpnessScore = Math.max(
      10,
      Math.min(99, Math.round((Math.sqrt(Math.max(0, variance)) / 32) * 100))
    );
    const brightnessScore = Math.max(
      5,
      Math.min(100, Math.round((lumSum / gray.length / 255) * 100))
    );

    return { sharpnessScore, brightnessScore };
  } catch {
    return { sharpnessScore: 80, brightnessScore: 80 };
  }
}

function base64UrlDecode(segment: string): string {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const full = padded + "=".repeat(padLen);
  const bin = atob(full);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8").decode(bytes);
}

export function decodeCodeString(raw: string, format = "QR Code"): DecodedCodePayload {
  const trimmed = raw.trim();

  // 1. GST e-Invoice Signed JWT QR
  if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(trimmed)) {
    try {
      const payloadJson = JSON.parse(base64UrlDecode(trimmed.split(".")[1])) as Record<
        string,
        unknown
      >;
      const nestedData =
        typeof payloadJson.data === "string"
          ? (JSON.parse(payloadJson.data) as Record<string, unknown>)
          : payloadJson;

      const fields: Record<string, string> = {};
      for (const [k, v] of Object.entries(nestedData)) {
        if (v !== null && v !== undefined) fields[k] = String(v);
      }
      return {
        format: "GST e-Invoice Signed QR",
        rawValue: `${trimmed.slice(0, 36)}… (JWT decoded)`,
        kind: "gst_einvoice",
        parsedFields: fields,
      };
    } catch {
      // Fallback if malformed JWT
    }
  }

  // 2. UPI Payment QR
  if (/^upi:\/\/pay\?/i.test(trimmed)) {
    const params = new URLSearchParams(trimmed.split("?")[1] ?? "");
    const fields: Record<string, string> = {};
    if (params.get("pa")) fields["Payee VPA"] = params.get("pa") ?? "";
    if (params.get("pn")) fields["Payee Name"] = params.get("pn") ?? "";
    if (params.get("am")) fields["Amount"] = `₹${params.get("am")}`;
    if (params.get("tn")) fields["Note"] = params.get("tn") ?? "";
    return {
      format: "UPI Payment QR",
      rawValue: trimmed,
      kind: "upi",
      parsedFields: fields,
    };
  }

  // 3. Aadhaar XML QR (mask uid immediately!)
  if (/<PrintLetterBarcodeData/i.test(trimmed)) {
    const redacted = trimmed.replace(
      /uid="(\d{8})(\d{4})"/i,
      'uid="XXXX-XXXX-$2"'
    );
    const fields: Record<string, string> = {};
    const uidM = redacted.match(/uid="([^"]+)"/i);
    const nameM = redacted.match(/name="([^"]+)"/i);
    const dobM = redacted.match(/(?:dob|yob)="([^"]+)"/i);
    if (uidM) fields["Masked UID"] = uidM[1];
    if (nameM) fields["Name"] = nameM[1];
    if (dobM) fields["DOB / YOB"] = dobM[1];
    return {
      format: "Aadhaar XML QR",
      rawValue: redacted,
      kind: "aadhaar_qr",
      parsedFields: fields,
    };
  }

  // 4. Generic JSON QR
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const fields: Record<string, string> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (v !== null && v !== undefined) fields[k] = String(v);
      }
      return {
        format,
        rawValue: trimmed,
        kind: "json",
        parsedFields: fields,
      };
    } catch {
      // Fall through
    }
  }

  // 5. URL or Plain text
  if (/^https?:\/\//i.test(trimmed)) {
    return { format, rawValue: trimmed, kind: "url" };
  }
  return { format, rawValue: trimmed, kind: "text" };
}

/**
 * Scans full canvas + 4 corners for QR codes (jsQR) and multi-format barcodes (@zxing/browser).
 */
export async function scanCanvasCodes(
  canvas: HTMLCanvasElement
): Promise<DecodedCodePayload[]> {
  const results: DecodedCodePayload[] = [];
  const seenRaw = new Set<string>();

  const addUnique = (raw: string, format: string) => {
    const key = raw.trim();
    if (!key || seenRaw.has(key)) return;
    seenRaw.add(key);
    results.push(decodeCodeString(key, format));
  };

  try {
    const jsQR = (await import("jsqr")).default;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Regions: full page + 4 corner quadrants (captures small e-Invoice QRs cleanly)
      const w = canvas.width;
      const h = canvas.height;
      const regions: [number, number, number, number][] = [
        [0, 0, w, h],
        [Math.floor(w * 0.45), 0, Math.ceil(w * 0.55), Math.ceil(h * 0.45)],
        [0, 0, Math.ceil(w * 0.55), Math.ceil(h * 0.45)],
        [Math.floor(w * 0.45), Math.floor(h * 0.55), Math.ceil(w * 0.55), Math.ceil(h * 0.45)],
        [0, Math.floor(h * 0.55), Math.ceil(w * 0.55), Math.ceil(h * 0.45)],
      ];

      for (const [rx, ry, rw, rh] of regions) {
        if (rw < 24 || rh < 24) continue;
        const imgData = ctx.getImageData(rx, ry, rw, rh);
        const qr = jsQR(imgData.data, rw, rh, { inversionAttempts: "attemptBoth" });
        if (qr && qr.data) {
          addUnique(qr.data, "QR Code");
        }
      }
    }
  } catch {
    // Continue to zxing pass
  }

  // Secondary multi-format barcode pass (1D Code128 / EAN / DataMatrix / PDF417)
  if (results.length === 0) {
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const reader = new BrowserMultiFormatReader();
      const dataUrl = canvas.toDataURL("image/png");
      const decoded = await reader.decodeFromImageUrl(dataUrl);
      if (decoded && decoded.getText()) {
        addUnique(decoded.getText(), decoded.getBarcodeFormat().toString());
      }
    } catch {
      // No barcode found (expected on documents without barcodes)
    }
  }

  return results;
}
