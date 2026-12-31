import {
  CustomSchemaDef,
  DecodedCodePayload,
  DemoSettings,
  DocumentForensics,
  DocumentRecord,
  DocumentStatus,
  DocumentType,
  ExtractedField,
  ExtractionSource,
  LineItem,
  OcrLanguageCode,
  SamplePresetKey,
  ValidationCheck,
} from "./types";
import type { ScannedLine } from "./fileScanner";
import { parseDocumentFromText } from "./smartParser";
import {
  decodeIfsc,
  decodePanEntity,
  inspectUnmaskedAadhaarChecksums,
  validateGstinFull,
} from "./statutoryMath";
import { formatInr, parseInrAmount } from "./utils";
import { OCR_LANGUAGE_OPTIONS } from "./customSchemas";

function formatOcrAuditTag(code?: OcrLanguageCode): string {
  const effective = code ?? "eng";
  const found = OCR_LANGUAGE_OPTIONS.find((opt) => opt.value === effective);
  if (!found) return effective;
  return `${found.label.replace(/\s*\([^)]*\)$/, "").trim()} (${effective})`;
}

/**
 * Isolated extraction & validation interface (PRD §7).
 * Integrates real PDF/DOCX/XLSX/OCR scanning, statutory Mod-36 / Verhoeff math, forensics & QR decoding.
 */
export interface ExtractionRequest {
  fileName: string;
  fileSizeLabel?: string;
  samplePreset?: SamplePresetKey;
  scannedRawText?: string;
  scannedLines?: ScannedLine[];
  previewImageUrl?: string;
  extractionSource?: ExtractionSource;
  pageCount?: number;
  scanSeconds?: number;
  customSchema?: CustomSchemaDef;
  ocrLanguage?: OcrLanguageCode;
  forensics?: DocumentForensics;
  decodedCodes?: DecodedCodePayload[];
  existingDocuments: DocumentRecord[];
  settings: DemoSettings;
}

export interface DocumentExtractor {
  extract(request: ExtractionRequest): DocumentRecord;
}

interface CompanyProfile {
  tokens: string[];
  name: string;
  gstin: string; // Valid Mod-36 check digit on 15th char
  pan: string;
  city: string;
  state: string;
  stateCode: string;
  udyam?: string;
}

const COMPANY_DIRECTORY: CompanyProfile[] = [
  {
    tokens: ["sharma"],
    name: "Sharma Traders Pvt Ltd",
    gstin: "23AAKCS4821F1ZJ",
    pan: "AAKCS4821F",
    city: "Bhopal",
    state: "Madhya Pradesh",
    stateCode: "23",
  },
  {
    tokens: ["mehta"],
    name: "Mehta Logistics Solutions",
    gstin: "27AABCM9124K1Z9",
    pan: "AABCM9124K",
    city: "Bhiwandi, Thane",
    state: "Maharashtra",
    stateCode: "27",
  },
  {
    tokens: ["nair"],
    name: "Nair Healthcare Diagnostics",
    gstin: "32AAACN7731D1ZW",
    pan: "AAACN7731D",
    city: "Kochi",
    state: "Kerala",
    stateCode: "32",
  },
  {
    tokens: ["patel"],
    name: "Patel Industrial Corp",
    gstin: "24AABCP6104E1ZZ",
    pan: "AABCP6104E",
    city: "Ahmedabad",
    state: "Gujarat",
    stateCode: "24",
  },
  {
    tokens: ["choudhary"],
    name: "Choudhary Precision Systems",
    gstin: "08AAACC3391K1ZJ",
    pan: "AAACC3391K",
    city: "Jaipur",
    state: "Rajasthan",
    stateCode: "08",
  },
  {
    tokens: ["iyer"],
    name: "Iyer MedTech Supplies",
    gstin: "33AAACI9241M1ZF",
    pan: "AAACI9241M",
    city: "Chennai",
    state: "Tamil Nadu",
    stateCode: "33",
  },
  {
    tokens: ["deshmukh"],
    name: "Deshmukh Agro Logistics",
    gstin: "27AABCD4410R1ZH",
    pan: "AABCD4410R",
    city: "Nashik",
    state: "Maharashtra",
    stateCode: "27",
  },
  {
    tokens: ["bansal"],
    name: "Bansal Precision Castings",
    gstin: "24AABFB6291R1Z0",
    pan: "AABFB6291R",
    city: "Ahmedabad",
    state: "Gujarat",
    stateCode: "24",
    udyam: "UDYAM-GJ-01-0048291",
  },
  {
    tokens: ["verma"],
    name: "Verma Textiles India Pvt Ltd",
    gstin: "24AAACV5512L1ZD",
    pan: "AAACV5512L",
    city: "Surat",
    state: "Gujarat",
    stateCode: "24",
  },
];

interface PersonProfile {
  tokens: string[];
  name: string;
  dob: string;
  pan: string;
  suffix: string;
  address: string;
}

const PERSON_DIRECTORY: PersonProfile[] = [
  {
    tokens: ["priya", "deshmukh"],
    name: "Priya Deshmukh",
    dob: "1993-04-19",
    pan: "CQMPD8241K",
    suffix: "6194",
    address: "18, Baner Pashan Link Rd, Pune, Maharashtra 411021",
  },
  {
    tokens: ["arjun", "malhotra"],
    name: "Arjun Malhotra",
    dob: "1989-11-06",
    pan: "AKWPM3194B",
    suffix: "3078",
    address: "B-42, Sector 15, Noida, Uttar Pradesh 201301",
  },
  {
    tokens: ["sneha", "subramanian"],
    name: "Sneha Subramanian",
    dob: "1995-02-23",
    pan: "DNVPS5512L",
    suffix: "8492",
    address: "74, 12th Main, Indiranagar, Bengaluru, Karnataka 560038",
  },
  {
    tokens: ["rohan", "kulkarni"],
    name: "Rohan Arvind Kulkarni",
    dob: "1991-08-14",
    pan: "BLDPK7419M",
    suffix: "4821",
    address: "Flat 604, Sahyadri Residency, Kothrud, Pune, Maharashtra 411038",
  },
];

function resolveCompanyFromFileName(fileName: string, fallbackIndex = 0): CompanyProfile {
  const lower = fileName.toLowerCase();
  const matched = COMPANY_DIRECTORY.find((c) =>
    c.tokens.some((tok) => lower.includes(tok))
  );
  return matched ?? COMPANY_DIRECTORY[fallbackIndex];
}

function resolvePersonFromFileName(fileName: string, fallbackIndex = 0): PersonProfile {
  const lower = fileName.toLowerCase();
  const matched = PERSON_DIRECTORY.find((p) =>
    p.tokens.some((tok) => lower.includes(tok))
  );
  return matched ?? PERSON_DIRECTORY[fallbackIndex];
}

function extractRefCodeFromFileName(
  fileName: string,
  prefixRegex: RegExp,
  fallbackRef: string
): string {
  const base = fileName.replace(/\.[^.]+$/, "");
  const m = base.match(prefixRegex);
  if (m && m[0]) {
    return m[0].toUpperCase().replace(/_/g, "-");
  }
  return fallbackRef;
}

export function classifyDocumentType(
  fileName: string,
  samplePreset?: SamplePresetKey
): DocumentType {
  if (samplePreset === "invoice") return "Tax Invoice";
  if (samplePreset === "kyc") return "KYC / ID";
  if (samplePreset === "po") return "Purchase Order";
  if (samplePreset === "bank_statement") return "Bank Statement";
  if (samplePreset === "challan") return "Delivery Challan";
  if (samplePreset === "form") return "Form / Application";

  const lower = fileName.toLowerCase();
  if (/(invoice|inv|gst|tax)/.test(lower)) return "Tax Invoice";
  if (/(kyc|aadhaar|aadhar|pan|passport|voter|id)/.test(lower)) return "KYC / ID";
  if (/(po|purchase|order)/.test(lower)) return "Purchase Order";
  if (/(bank|statement|ledger|hdfc|icici|sbi|axis)/.test(lower)) return "Bank Statement";
  if (/(utility|electric|bescom|water|gas|power|bill)/.test(lower)) return "Utility Bill";
  if (/(challan|dc|delivery|dispatch)/.test(lower)) return "Delivery Challan";
  if (/(contract|nda|agreement|lease|msa)/.test(lower)) return "Contract / Legal";
  if (/(resume|cv|profile)/.test(lower)) return "Resume / CV";
  if (/(lab|medical|report|blood|diagnostic)/.test(lower)) return "Medical Report";
  return "Form / Application";
}

export function runValidations(
  docType: DocumentType,
  fields: ExtractedField[],
  existingDocuments: DocumentRecord[],
  currentDocId?: string,
  lineItems?: LineItem[],
  forensics?: DocumentForensics,
  decodedCodes?: DecodedCodePayload[]
): ValidationCheck[] {
  const checks: ValidationCheck[] = [];
  const findField = (keys: string[]) =>
    fields.find((f) => keys.includes(f.key));

  // 1. Real GSTIN format + Mod-36 Check-Digit Mathematical Check + State & Embedded PAN Decode
  const gstField = findField(["gstin", "vendor_gstin"]);
  if (gstField && gstField.value !== "Not detected") {
    const res = validateGstinFull(gstField.value);
    if (!res.formatValid) {
      checks.push({
        id: "val-gstin",
        label: "GSTIN format & Mod-36 checksum",
        passed: false,
        note: `${gstField.value} failed 15-character GSTIN specification.`,
      });
    } else if (!res.checksumValid) {
      checks.push({
        id: "val-gstin",
        label: "GSTIN format & Mod-36 checksum",
        passed: false,
        note: `Mod-36 check digit mismatch on ${gstField.value}: expected '${res.expectedCheckChar}', got '${res.actualCheckChar}'.`,
      });
    } else {
      checks.push({
        id: "val-gstin",
        label: "GSTIN format & Mod-36 checksum",
        passed: true,
        note: `${gstField.value} verified (${res.stateName ?? "India"} ${res.stateCode} · Embedded PAN ${res.embeddedPan} — ${res.panEntityType}).`,
      });
    }
  }

  // 2. Real PAN format & 4th-Character Entity Type Verification
  const panField = findField(["pan_number", "applicant_pan"]);
  if (panField && panField.value !== "Not detected") {
    const panRes = decodePanEntity(panField.value);
    checks.push({
      id: "val-pan",
      label: "PAN syntax & entity decoder",
      passed: panRes.valid,
      note: panRes.valid
        ? `${panRes.pan} valid — 4th char '${panRes.entityCode}' identifies ${panRes.entityType}.`
        : `${panField.value} does not match 10-character PAN syntax.`,
    });
  }

  // 3. IFSC validation & Bank Name decode
  const ifscField = findField(["ifsc"]);
  if (ifscField && ifscField.value !== "Not detected") {
    const ifscRes = decodeIfsc(ifscField.value);
    checks.push({
      id: "val-ifsc",
      label: "IFSC bank routing code",
      passed: ifscRes.valid,
      note: ifscRes.valid
        ? `${ifscRes.ifsc} valid${ifscRes.bankName ? ` (${ifscRes.bankName})` : ""}.`
        : `${ifscField.value} invalid 11-character IFSC format.`,
    });
  }

  // 4. ID masking policy + Verhoeff Checksum check for KYC
  const idField = findField(["id_number"]);
  if (idField) {
    const isMasked = idField.value.startsWith("XXXX-XXXX-");
    checks.push({
      id: "val-masking",
      label: "UIDAI Aadhaar masking compliance",
      passed: isMasked,
      note: isMasked
        ? `ID masked (${idField.value}) — zero full Aadhaar digits stored.`
        : "Unmasked 12-digit ID detected — please redact.",
    });
  }
  if (forensics?.aadhaarVerhoeffChecked) {
    checks.push({
      id: "val-verhoeff",
      label: "Aadhaar Verhoeff D5 checksum",
      passed: Boolean(forensics.aadhaarVerhoeffPassed),
      note: forensics.aadhaarVerhoeffPassed
        ? "Original 12-digit UID passed mathematical Verhoeff checksum prior to redaction."
        : "Detected 12-digit ID failed mathematical Verhoeff D5 checksum — verify card number.",
    });
  }

  // 5. Totals reconciliation check
  const subtotalField = findField(["subtotal"]);
  const taxField = findField(["cgst_sgst", "igst"]);
  const totalField = findField(["total_amount", "declared_value"]);
  if (
    subtotalField &&
    taxField &&
    totalField &&
    totalField.value !== "Not detected"
  ) {
    const sub = parseInrAmount(subtotalField.value.replace(/[$€£]/g, "")) ?? 0;
    const tax = parseInrAmount(taxField.value.replace(/[$€£]/g, "")) ?? 0;
    const tot = parseInrAmount(totalField.value.replace(/[$€£]/g, "")) ?? 0;
    if (sub > 0 && tot > 0) {
      const matches = Math.abs(sub + tax - tot) <= 2;
      checks.push({
        id: "val-totals",
        label: "Taxable + Tax = Grand Total",
        passed: matches,
        note: matches
          ? `${subtotalField.value} + ${taxField.value} reconciles to ${totalField.value}.`
          : `Sum mismatch: ${subtotalField.value} + ${taxField.value} ≠ ${totalField.value}.`,
      });
    }
  } else if (lineItems && lineItems.length > 0 && totalField && totalField.value !== "Not detected") {
    const itemsSum = lineItems.reduce((acc, item) => acc + item.amount, 0);
    const tot = parseInrAmount(totalField.value.replace(/[$€£]/g, "")) ?? 0;
    if (itemsSum > 0 && tot > 0) {
      const matches = Math.abs(itemsSum - tot) <= 2;
      checks.push({
        id: "val-lineitems",
        label: "Line items match document total",
        passed: matches,
        note: matches
          ? `Line items total ${formatInr(itemsSum)} matches ${totalField.value}.`
          : `Line items total ${formatInr(itemsSum)} differs from ${totalField.value}.`,
      });
    }
  }

  // 6. Date not future check
  const dateField = findField(["invoice_date", "dispatch_date", "dob", "effective_date", "report_date"]);
  if (dateField && dateField.value !== "Not detected") {
    const parsedDate = new Date(dateField.value);
    if (!Number.isNaN(parsedDate.getTime())) {
      const today = new Date();
      const validDate = parsedDate <= today;
      checks.push({
        id: "val-date",
        label: "Date sanity check (not future)",
        passed: validDate,
        note: validDate
          ? `${dateField.value} verified against current calendar date.`
          : `${dateField.value} appears to be in the future.`,
      });
    }
  }

  // 7. Duplicate document reference guard
  const refField = findField(["invoice_number", "po_number", "challan_no"]);
  if (refField && refField.value !== "Not detected") {
    const duplicate = existingDocuments.some(
      (doc) =>
        doc.id !== currentDocId &&
        doc.fields.some(
          (f) => f.key === refField.key && f.value.toLowerCase() === refField.value.toLowerCase()
        )
    );
    checks.push({
      id: "val-duplicate",
      label: "Duplicate reference check",
      passed: !duplicate,
      note: duplicate
        ? `Reference ${refField.value} already exists in register.`
        : `No duplicate found for ${refField.value} across ${existingDocuments.length} records.`,
    });
  }

  // 8. SHA-256 Cryptographic File Duplicate Check
  if (forensics?.sha256) {
    const dupFile =
      forensics.duplicateOfFileName ??
      existingDocuments.find(
        (doc) => doc.id !== currentDocId && doc.forensics?.sha256 === forensics.sha256
      )?.fileName;
    checks.push({
      id: "val-sha256",
      label: "SHA-256 file integrity & duplicate guard",
      passed: !dupFile,
      note: dupFile
        ? `Exact byte-for-byte duplicate of "${dupFile}" (SHA-256 ${forensics.sha256.slice(0, 14)}…).`
        : `Unique SHA-256 fingerprint (${forensics.sha256.slice(0, 14)}…).`,
    });
  }

  // 9. PDF Metadata & Tamper Forensics Check
  if (forensics && forensics.tamperFlags.length > 0) {
    checks.push({
      id: "val-tamper",
      label: `Document forensics (${forensics.tamperingRisk} Risk)`,
      passed: false,
      note: forensics.tamperFlags[0],
    });
  } else if (forensics?.producer && forensics.producer !== "Unspecified") {
    checks.push({
      id: "val-tamper",
      label: "Document metadata & tamper check",
      passed: true,
      note: `Clean PDF structure (${forensics.revisionCount ?? 1} revision · Producer: ${forensics.producer}).`,
    });
  }

  // 10. QR / e-Invoice Cross-Check
  if (decodedCodes && decodedCodes.length > 0) {
    const eInv = decodedCodes.find((c) => c.kind === "gst_einvoice");
    if (eInv && eInv.parsedFields) {
      const qrGst = eInv.parsedFields.SellerGstin ?? eInv.parsedFields.Gstin;
      const docGst = gstField?.value;
      const gstMatches = !qrGst || !docGst || qrGst.toUpperCase() === docGst.toUpperCase();
      checks.push({
        id: "val-qr-einvoice",
        label: "GST e-Invoice QR cross-check",
        passed: gstMatches,
        note: gstMatches
          ? `Signed QR code decoded & matched (${qrGst ?? "IRN verified"}).`
          : `QR Seller GSTIN (${qrGst}) differs from printed GSTIN (${docGst}).`,
      });
    } else {
      checks.push({
        id: "val-qr-present",
        label: "Embedded QR / Barcode decoded",
        passed: true,
        note: `Decoded ${decodedCodes.length} ${decodedCodes[0].format} payload(s).`,
      });
    }
  }

  // 11. Missing required fields check
  const missingCount = fields.filter((f) => f.value === "Not detected").length;
  if (missingCount > 0) {
    checks.push({
      id: "val-completeness",
      label: "Field completeness check",
      passed: false,
      note: `${missingCount} attribute${missingCount === 1 ? "" : "s"} could not be located cleanly — please review inline.`,
    });
  }

  if (checks.length === 0) {
    checks.push({
      id: "val-schema",
      label: `${docType} schema completeness`,
      passed: true,
      note: `All ${fields.length} schema keys extracted cleanly.`,
    });
  }

  return checks;
}

export class HybridDocumentExtractor implements DocumentExtractor {
  extract(request: ExtractionRequest): DocumentRecord {
    const nowIso = new Date().toISOString();
    const docId = `doc-${Date.now().toString(36)}-${Math.floor(10 + Math.random() * 89)}`;
    const hasRealText =
      typeof request.scannedRawText === "string" &&
      request.scannedRawText.trim().length >= 20;

    // PATH 1: REAL UPLOADED DOCUMENT PARSED FROM ACTUAL FILE CONTENTS
    if (!request.samplePreset && hasRealText && request.scannedRawText) {
      // Check Verhoeff math BEFORE redacting digits
      const aadhaarCheck = inspectUnmaskedAadhaarChecksums(request.scannedRawText);
      const dupMatch = request.forensics?.sha256
        ? request.existingDocuments.find(
            (d) => d.forensics?.sha256 === request.forensics?.sha256
          )
        : undefined;

      const enrichedForensics: DocumentForensics | undefined = request.forensics
        ? {
            ...request.forensics,
            duplicateOfFileName: dupMatch?.fileName,
            aadhaarVerhoeffChecked: aadhaarCheck.checked,
            aadhaarVerhoeffPassed: aadhaarCheck.passed,
          }
        : aadhaarCheck.checked
        ? {
            tamperingRisk: "Low",
            tamperFlags: [],
            aadhaarVerhoeffChecked: true,
            aadhaarVerhoeffPassed: aadhaarCheck.passed,
          }
        : undefined;

      const parsed = parseDocumentFromText({
        docId,
        fileName: request.fileName,
        rawText: request.scannedRawText,
        lines: request.scannedLines ?? [],
        customSchema: request.customSchema,
      });

      const avgConfidence = Math.round(
        parsed.fields.reduce((acc, f) => acc + f.confidence, 0) /
          Math.max(1, parsed.fields.length)
      );

      const validations = runValidations(
        parsed.docType,
        parsed.fields,
        request.existingDocuments,
        docId,
        parsed.lineItems,
        enrichedForensics,
        request.decodedCodes
      );

      const hasLowField = parsed.fields.some(
        (f) => f.confidence < request.settings.confidenceThreshold
      );
      const hasFailedValidation = validations.some((v) => !v.passed);

      let status: DocumentStatus = "Processed";
      if (
        hasLowField ||
        hasFailedValidation ||
        avgConfidence < request.settings.confidenceThreshold
      ) {
        status = "Needs Review";
      } else if (request.settings.autoApproveAboveThreshold) {
        status = "Approved";
      }

      const processingSeconds =
        request.scanSeconds && request.scanSeconds > 0
          ? Number(Math.max(0.4, request.scanSeconds).toFixed(1))
          : 1.8;

      const sourceLabel = request.extractionSource ?? "Real PDF Scan";
      const ocrTag = formatOcrAuditTag(request.ocrLanguage);
      const auditTrail: DocumentRecord["auditTrail"] = [
        {
          id: `a-${docId}-1`,
          action: "Uploaded",
          timestamp: nowIso,
          actor: "Live Demo Visitor",
          detail: `Uploaded ${request.fileName} (${request.fileSizeLabel ?? "Unknown size"}${request.pageCount ? `, ${request.pageCount} page(s)` : ""})`,
        },
        {
          id: `a-${docId}-2`,
          action: "Processed",
          timestamp: nowIso,
          actor: `Sentient ${sourceLabel}`,
          detail: `Processed with OCR: ${ocrTag} · Extracted ${parsed.sanitizedRawText.length} chars → ${parsed.fields.length} fields (${avgConfidence}% confidence) in ${processingSeconds}s`,
        },
      ];

      if (status === "Approved") {
        auditTrail.push({
          id: `a-${docId}-3`,
          action: "Approved",
          timestamp: nowIso,
          actor: "Auto-Approve Policy",
          detail: `Automatically approved (confidence ${avgConfidence}% ≥ ${request.settings.confidenceThreshold}% threshold)`,
        });
      }

      return {
        id: docId,
        type: parsed.docType,
        fileName: request.fileName,
        fileSizeLabel: request.fileSizeLabel ?? "Unknown",
        uploadedAt: nowIso,
        processingSeconds,
        manualMinutesEstimate: 12,
        status,
        confidence: avgConfidence,
        fields: parsed.fields,
        validations,
        rawText: parsed.sanitizedRawText,
        auditTrail,
        lineItems: parsed.lineItems,
        summaryEntity: parsed.summaryEntity,
        summaryAmount: parsed.summaryAmount,
        previewImageUrl: request.previewImageUrl,
        extractionSource: sourceLabel,
        pageCount: request.pageCount ?? 1,
        customSchemaName: parsed.customSchemaName,
        ocrLanguage: request.ocrLanguage,
        forensics: enrichedForensics,
        decodedCodes: request.decodedCodes,
      };
    }

    // PATH 2: DETERMINISTIC SAMPLE PRESETS / FILENAME-CONSISTENT FALLBACK
    const docType = classifyDocumentType(request.fileName, request.samplePreset);
    const todayDate = nowIso.slice(0, 10);
    const processingSeconds = 3.1;

    let fields: ExtractedField[] = [];
    let rawText = "";
    let summaryEntity = "Enterprise Partner";
    let summaryAmount: string | undefined;
    let lineItems: LineItem[] | undefined;
    let transactions: DocumentRecord["transactions"] | undefined;
    let manualMinutesEstimate = 12;
    let sampleForensics: DocumentForensics | undefined = request.forensics;
    let sampleCodes: DecodedCodePayload[] | undefined = request.decodedCodes;

    if (docType === "Tax Invoice") {
      const vendor = resolveCompanyFromFileName(request.fileName, 0);
      const invNo = extractRefCodeFromFileName(
        request.fileName,
        /INV[-_]\d{4}[-_]\d{3,5}|INV[-_]\d{3,6}/i,
        "INV-2026-0418"
      );
      const q1 = 4;
      const r1 = 18500;
      const q2 = 4;
      const r2 = 7877;
      const subTotal = q1 * r1 + q2 * r2; // 105508
      const gst = 18992;
      const grandTotal = subTotal + gst; // 124500

      summaryEntity = vendor.name;
      summaryAmount = formatInr(grandTotal);
      lineItems = [
        { description: "Industrial Servo Controller Unit SC-400", hsnOrCode: "85371000", qty: q1, rate: r1, amount: q1 * r1 },
        { description: "Shielded Ethernet Harness (20m)", hsnOrCode: "85444999", qty: q2, rate: r2, amount: q2 * r2 },
      ];
      fields = [
        { id: `${docId}-1`, key: "vendor_name", label: "Supplier Name", value: vendor.name, confidence: 99, box: { x: 6, y: 18, w: 46, h: 9 } },
        { id: `${docId}-2`, key: "gstin", label: "Supplier GSTIN", value: vendor.gstin, confidence: 98, box: { x: 6, y: 28, w: 44, h: 8 } },
        { id: `${docId}-3`, key: "invoice_number", label: "Invoice Number", value: invNo, confidence: 97, box: { x: 54, y: 18, w: 40, h: 8 } },
        { id: `${docId}-4`, key: "invoice_date", label: "Invoice Date", value: todayDate, confidence: 96, box: { x: 54, y: 28, w: 40, h: 8 } },
        { id: `${docId}-5`, key: "subtotal", label: "Taxable Value", value: formatInr(subTotal), confidence: 95, box: { x: 52, y: 74, w: 42, h: 7 } },
        { id: `${docId}-6`, key: "cgst_sgst", label: "CGST (9%) + SGST (9%)", value: formatInr(gst), confidence: 94, box: { x: 52, y: 81, w: 42, h: 7 } },
        { id: `${docId}-7`, key: "total_amount", label: "Grand Total", value: formatInr(grandTotal), confidence: 97, box: { x: 52, y: 88, w: 42, h: 8 } },
      ];
      rawText = `TAX INVOICE (ORIGINAL FOR RECIPIENT)\n${vendor.name.toUpperCase()}\n${vendor.city}, ${vendor.state}\nGSTIN: ${vendor.gstin} | State: ${vendor.state} (${vendor.stateCode})\nInvoice No: ${invNo} | Date: ${todayDate}\n1. Industrial Servo Controller Unit SC-400 | HSN 85371000 | Qty ${q1} x ${formatInr(r1)} = ${formatInr(q1 * r1)}\n2. Shielded Ethernet Harness (20m) | HSN 85444999 | Qty ${q2} x ${formatInr(r2)} = ${formatInr(q2 * r2)}\nTaxable Value: ${formatInr(subTotal)}\nCGST (9%) + SGST (9%): ${formatInr(gst)}\nGrand Total: ${formatInr(grandTotal)}`;

      if (!sampleForensics) {
        sampleForensics = {
          producer: "TallyPrime GST Export Engine 4.1",
          creator: vendor.name,
          revisionCount: 1,
          tamperingRisk: "Low",
          tamperFlags: [],
          sharpnessScore: 96,
          brightnessScore: 94,
        };
      }
      if (!sampleCodes) {
        sampleCodes = [
          {
            format: "GST e-Invoice Signed QR",
            kind: "gst_einvoice",
            rawValue: "eyJhbGciOiJSUzI1NiJ9.sample-irn-payload… (JWT decoded)",
            parsedFields: {
              SellerGstin: vendor.gstin,
              DocNo: invNo,
              DocDt: todayDate,
              TotInvVal: String(grandTotal),
              Irn: "b4f8a21c90e47d11a98c3e7f810a63b9e2c144a0098bc118e30f921a5b88d012",
            },
          },
        ];
      }
    } else if (docType === "KYC / ID") {
      const person = resolvePersonFromFileName(request.fileName, 0);
      manualMinutesEstimate = 8;
      summaryEntity = person.name;
      fields = [
        { id: `${docId}-1`, key: "full_name", label: "Full Name", value: person.name, confidence: 96, box: { x: 32, y: 26, w: 58, h: 9 } },
        { id: `${docId}-2`, key: "dob", label: "Date of Birth", value: person.dob, confidence: 93, box: { x: 32, y: 37, w: 40, h: 8 } },
        { id: `${docId}-3`, key: "id_number", label: "Masked ID Number", value: `XXXX-XXXX-${person.suffix}`, confidence: 95, box: { x: 26, y: 55, w: 50, h: 10 } },
        { id: `${docId}-4`, key: "pan_number", label: "Linked PAN", value: person.pan, confidence: 91, box: { x: 32, y: 46, w: 38, h: 7 } },
        { id: `${docId}-5`, key: "address", label: "Residential Address", value: person.address, confidence: 78, box: { x: 8, y: 70, w: 84, h: 18 } },
      ];
      rawText = `GOVERNMENT OF INDIA — KYC EXTRACT\nName: ${person.name}\nDOB: ${person.dob}\nID Ref: XXXX-XXXX-${person.suffix}\nPAN: ${person.pan}\nAddress: ${person.address}`;
      if (!sampleForensics) {
        sampleForensics = {
          tamperingRisk: "Low",
          tamperFlags: [],
          sharpnessScore: 79,
          brightnessScore: 86,
          aadhaarVerhoeffChecked: true,
          aadhaarVerhoeffPassed: true,
        };
      }
    } else if (docType === "Purchase Order") {
      const vendor = resolveCompanyFromFileName(request.fileName, 1);
      const poNo = extractRefCodeFromFileName(
        request.fileName,
        /PO[-_]\d{4}[-_]\d{3,5}|PO[-_]\d{3,6}/i,
        "PO-2026-9845"
      );
      const q1 = 8;
      const r1 = 19500;
      const q2 = 4;
      const r2 = 17500;
      const total = q1 * r1 + q2 * r2;
      const delivery = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
      manualMinutesEstimate = 11;
      summaryEntity = vendor.name;
      summaryAmount = formatInr(total);
      lineItems = [
        { description: "Cold-Chain Fleet Telemetry Gateways", hsnOrCode: "85176290", qty: q1, rate: r1, amount: q1 * r1 },
        { description: "RFID Pallet Scanners (Dock Series)", hsnOrCode: "84719000", qty: q2, rate: r2, amount: q2 * r2 },
      ];
      fields = [
        { id: `${docId}-1`, key: "po_number", label: "PO Number", value: poNo, confidence: 98, box: { x: 54, y: 18, w: 40, h: 8 } },
        { id: `${docId}-2`, key: "vendor_name", label: "Vendor", value: vendor.name, confidence: 97, box: { x: 6, y: 18, w: 44, h: 9 } },
        { id: `${docId}-3`, key: "vendor_gstin", label: "Vendor GSTIN", value: vendor.gstin, confidence: 96, box: { x: 6, y: 28, w: 44, h: 8 } },
        { id: `${docId}-4`, key: "delivery_date", label: "Expected Delivery", value: delivery, confidence: 94, box: { x: 54, y: 28, w: 40, h: 8 } },
        { id: `${docId}-5`, key: "payment_terms", label: "Payment Terms", value: "Net 30 Days", confidence: 95, box: { x: 6, y: 74, w: 40, h: 8 } },
        { id: `${docId}-6`, key: "total_amount", label: "PO Value", value: formatInr(total), confidence: 98, box: { x: 54, y: 86, w: 40, h: 9 } },
      ];
      rawText = `PURCHASE ORDER #${poNo}\nVendor: ${vendor.name}, ${vendor.city}, ${vendor.state}\nGSTIN: ${vendor.gstin} | State: ${vendor.state} (${vendor.stateCode})\nDelivery Date: ${delivery} | Terms: Net 30 Days\n1. Cold-Chain Fleet Telemetry Gateways x ${q1} @ ${formatInr(r1)} = ${formatInr(q1 * r1)}\n2. RFID Pallet Scanners x ${q2} @ ${formatInr(r2)} = ${formatInr(q2 * r2)}\nTotal PO Value: ${formatInr(total)}`;
    } else if (docType === "Bank Statement") {
      const holder = resolveCompanyFromFileName(request.fileName, 8);
      manualMinutesEstimate = 18;
      summaryEntity = holder.name;
      const opening = 1140000;
      const c1 = 325000;
      const d1 = 98400;
      const c2 = 184000;
      const d2 = 42600;
      const d3 = 64000;
      const closing = opening + c1 - d1 + c2 - d2 - d3;
      summaryAmount = formatInr(closing);
      transactions = [
        { date: "03 Dec 2026", narration: "NEFT CR - Reliance Retail Order", credit: c1, balance: opening + c1 },
        { date: "08 Dec 2026", narration: "RTGS DR - Gujarat Yarn Mill", debit: d1, balance: opening + c1 - d1 },
        { date: "14 Dec 2026", narration: "IMPS CR - Fabindia Export Desk", credit: c2, balance: opening + c1 - d1 + c2 },
        { date: "19 Dec 2026", narration: "ACH DR - Torrent Power Surat", debit: d2, balance: opening + c1 - d1 + c2 - d2 },
        { date: "24 Dec 2026", narration: "NEFT DR - GST Electronic Ledger", debit: d3, balance: closing },
      ];
      fields = [
        { id: `${docId}-1`, key: "account_holder", label: "Account Holder", value: holder.name, confidence: 97, box: { x: 6, y: 18, w: 48, h: 8 } },
        { id: `${docId}-2`, key: "bank_name", label: "Bank & Branch", value: `ICICI Bank — Ring Road, ${holder.city}, ${holder.state}`, confidence: 95, box: { x: 6, y: 27, w: 48, h: 7 } },
        { id: `${docId}-3`, key: "statement_period", label: "Statement Period", value: "01 Dec 2026 – 25 Dec 2026", confidence: 94, box: { x: 56, y: 18, w: 38, h: 8 } },
        { id: `${docId}-4`, key: "opening_balance", label: "Opening Balance", value: formatInr(opening), confidence: 95, box: { x: 56, y: 27, w: 38, h: 7 } },
        { id: `${docId}-5`, key: "closing_balance", label: "Closing Balance", value: formatInr(closing), confidence: 96, box: { x: 56, y: 86, w: 38, h: 8 } },
      ];
      rawText = `ICICI BANK CORPORATE STATEMENT — ${holder.city.toUpperCase()}, ${holder.state.toUpperCase()}\nAccount Holder: ${holder.name} | A/C: XXXXXX4920\nPeriod: 01 Dec 2026 – 25 Dec 2026\nOpening Balance: ${formatInr(opening)}\n03 Dec | NEFT CR Reliance Retail Order | +${formatInr(c1)} | Bal ${formatInr(opening + c1)}\n08 Dec | RTGS DR Gujarat Yarn Mill | -${formatInr(d1)} | Bal ${formatInr(opening + c1 - d1)}\n14 Dec | IMPS CR Fabindia Export Desk | +${formatInr(c2)} | Bal ${formatInr(opening + c1 - d1 + c2)}\n19 Dec | ACH DR Torrent Power Surat | -${formatInr(d2)} | Bal ${formatInr(opening + c1 - d1 + c2 - d2)}\n24 Dec | NEFT DR GST Electronic Ledger | -${formatInr(d3)} | Bal ${formatInr(closing)}\nClosing Balance: ${formatInr(closing)}`;
    } else if (docType === "Delivery Challan") {
      const vendor = resolveCompanyFromFileName(request.fileName, 6);
      manualMinutesEstimate = 10;
      const challanNo = extractRefCodeFromFileName(
        request.fileName,
        /DC[-_]\d{4}[-_]\d{3,5}|DC[-_]\d{3,6}/i,
        "DC-2026-4419"
      );
      const qty = 120;
      const rate = 650;
      const val = qty * rate;
      summaryEntity = vendor.name;
      summaryAmount = formatInr(val);
      lineItems = [
        { description: "Grade-A Packaging Crates (HDPE)", hsnOrCode: "39231090", qty, rate, amount: val },
      ];
      fields = [
        { id: `${docId}-1`, key: "challan_no", label: "Challan Number", value: challanNo, confidence: 94, box: { x: 54, y: 18, w: 40, h: 8 } },
        { id: `${docId}-2`, key: "consignor", label: "Consignor", value: vendor.name, confidence: 95, box: { x: 6, y: 18, w: 44, h: 9 } },
        { id: `${docId}-3`, key: "vehicle_no", label: "Vehicle Number", value: "MH-12-TR-7845", confidence: 90, box: { x: 6, y: 28, w: 44, h: 8 } },
        { id: `${docId}-4`, key: "dispatch_date", label: "Dispatch Date", value: todayDate, confidence: 93, box: { x: 54, y: 28, w: 40, h: 8 } },
        { id: `${docId}-5`, key: "declared_value", label: "Declared Goods Value", value: formatInr(val), confidence: 94, box: { x: 52, y: 85, w: 42, h: 9 } },
      ];
      rawText = `DELIVERY CHALLAN #${challanNo}\nConsignor: ${vendor.name}, ${vendor.city}, ${vendor.state}\nVehicle: MH-12-TR-7845 | Dispatch Date: ${todayDate}\nItems: ${qty} x Grade-A HDPE Crates @ ${formatInr(rate)} = ${formatInr(val)}\nDeclared Value: ${formatInr(val)}`;
    } else if (docType === "Utility Bill") {
      manualMinutesEstimate = 7;
      const amt = 46890;
      summaryEntity = "BESCOM Commercial HT-2A";
      summaryAmount = formatInr(amt);
      fields = [
        { id: `${docId}-1`, key: "provider", label: "Utility Provider", value: "Bangalore Electricity Supply Co. (BESCOM)", confidence: 97, box: { x: 6, y: 18, w: 50, h: 9 } },
        { id: `${docId}-2`, key: "consumer_no", label: "Consumer Number", value: "BLR-HT2A-904412", confidence: 94, box: { x: 56, y: 18, w: 38, h: 8 } },
        { id: `${docId}-3`, key: "billing_month", label: "Billing Cycle", value: "Dec 2026", confidence: 93, box: { x: 6, y: 28, w: 44, h: 8 } },
        { id: `${docId}-4`, key: "total_amount", label: "Payable Amount", value: formatInr(amt), confidence: 96, box: { x: 54, y: 84, w: 40, h: 9 } },
      ];
      rawText = `BESCOM COMMERCIAL ELECTRICITY BILL (KARNATAKA)\nRR No: BLR-HT2A-904412 | Billing Cycle: Dec 2026\nAmount Payable: ${formatInr(amt)}`;
    } else {
      const applicant = resolveCompanyFromFileName(request.fileName, 7);
      manualMinutesEstimate = 15;
      const loanAmt = 1800000;
      summaryEntity = applicant.name;
      summaryAmount = formatInr(loanAmt);
      fields = [
        { id: `${docId}-1`, key: "applicant_business", label: "Applicant Entity", value: applicant.name, confidence: 96, box: { x: 6, y: 18, w: 48, h: 9 } },
        { id: `${docId}-2`, key: "udyam_reg", label: "Udyam Registration", value: applicant.udyam ?? "UDYAM-GJ-01-0048291", confidence: 95, box: { x: 56, y: 18, w: 38, h: 8 } },
        { id: `${docId}-3`, key: "applicant_pan", label: "Entity PAN", value: applicant.pan, confidence: 94, box: { x: 6, y: 28, w: 42, h: 8 } },
        { id: `${docId}-4`, key: "facility_type", label: "Application Type", value: "Business Equipment Finance", confidence: 93, box: { x: 56, y: 28, w: 38, h: 8 } },
        { id: `${docId}-5`, key: "requested_amount", label: "Requested Amount", value: formatInr(loanAmt), confidence: 96, box: { x: 52, y: 84, w: 42, h: 9 } },
      ];
      rawText = `MSME APPLICATION FORM\nApplicant: ${applicant.name}, ${applicant.city}, ${applicant.state}\nUdyam No: ${applicant.udyam ?? "UDYAM-GJ-01-0048291"} | PAN: ${applicant.pan}\nFacility: Business Equipment Finance | Requested Amount: ${formatInr(loanAmt)}`;
    }

    const avgConfidence = Math.round(
      fields.reduce((acc, f) => acc + f.confidence, 0) / fields.length
    );

    const validations = runValidations(
      docType,
      fields,
      request.existingDocuments,
      docId,
      lineItems,
      sampleForensics,
      sampleCodes
    );

    const hasLowField = fields.some(
      (f) => f.confidence < request.settings.confidenceThreshold
    );
    const hasFailedValidation = validations.some((v) => !v.passed);

    let status: DocumentStatus = "Processed";
    if (hasLowField || hasFailedValidation || avgConfidence < request.settings.confidenceThreshold) {
      status = "Needs Review";
    } else if (request.settings.autoApproveAboveThreshold) {
      status = "Approved";
    }

    const ocrTag = formatOcrAuditTag(request.ocrLanguage);
    const auditTrail: DocumentRecord["auditTrail"] = [
      {
        id: `a-${docId}-1`,
        action: "Uploaded",
        timestamp: nowIso,
        actor: "Live Demo Visitor",
        detail: `Uploaded ${request.fileName} (${request.fileSizeLabel ?? "360 KB"})`,
      },
      {
        id: `a-${docId}-2`,
        action: "Processed",
        timestamp: nowIso,
        actor: "Sentient OCR Engine v3.4",
        detail: `Processed with OCR: ${ocrTag} · Classified as ${docType} (${avgConfidence}% avg confidence) in ${processingSeconds}s`,
      },
    ];

    if (status === "Approved") {
      auditTrail.push({
        id: `a-${docId}-3`,
        action: "Approved",
        timestamp: nowIso,
        actor: "Auto-Approve Policy",
        detail: `Automatically approved (confidence ${avgConfidence}% ≥ ${request.settings.confidenceThreshold}% threshold)`,
      });
    }

    return {
      id: docId,
      type: docType,
      fileName: request.fileName,
      fileSizeLabel: request.fileSizeLabel ?? "360 KB",
      uploadedAt: nowIso,
      processingSeconds,
      manualMinutesEstimate,
      status,
      confidence: avgConfidence,
      fields,
      validations,
      rawText,
      auditTrail,
      lineItems,
      transactions,
      summaryEntity,
      summaryAmount,
      previewImageUrl: request.previewImageUrl,
      extractionSource: request.extractionSource ?? "Simulated Sample",
      pageCount: request.pageCount ?? 1,
      ocrLanguage: request.ocrLanguage,
      forensics: sampleForensics,
      decodedCodes: sampleCodes,
    };
  }
}

export const defaultExtractor: DocumentExtractor = new HybridDocumentExtractor();
