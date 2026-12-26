import {
  DemoSettings,
  DocumentRecord,
  DocumentStatus,
  DocumentType,
  ExtractedField,
  ExtractionSource,
  LineItem,
  SamplePresetKey,
  ValidationCheck,
} from "./types";
import type { ScannedLine } from "./fileScanner";
import { parseDocumentFromText } from "./smartParser";
import { formatInr, parseInrAmount } from "./utils";

/**
 * Isolated extraction & validation interface (PRD §7).
 * Supports both real client-side PDF/OCR/Text scans AND built-in sample generation.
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
  existingDocuments: DocumentRecord[];
  settings: DemoSettings;
}

export interface DocumentExtractor {
  extract(request: ExtractionRequest): DocumentRecord;
}

const VENDOR_POOL = [
  { name: "Sharma Traders Pvt Ltd", gstin: "23AAKCS4821F1Z5", city: "Bhopal" },
  { name: "Patel Industrial Corp", gstin: "24AABCP6104E1Z8", city: "Ahmedabad" },
  { name: "Choudhary Precision Systems", gstin: "08AAACC3391K1Z4", city: "Jaipur" },
  { name: "Iyer MedTech Supplies", gstin: "33AAACI9241M1Z2", city: "Chennai" },
];

const PERSON_POOL = [
  { name: "Priya Deshmukh", dob: "1993-04-19", pan: "CQMPD8241K", suffix: "6194", address: "18, Baner Pashan Link Rd, Pune 411021" },
  { name: "Arjun Malhotra", dob: "1989-11-06", pan: "AKWPM3194B", suffix: "3078", address: "B-42, Sector 15, Noida, UP 201301" },
  { name: "Sneha Subramanian", dob: "1995-02-23", pan: "DNVPS5512L", suffix: "8492", address: "74, 12th Main, Indiranagar, Bengaluru 560038" },
];

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

const GST_STATE_CODES: Record<string, string> = {
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "27": "Maharashtra",
  "29": "Karnataka",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "36": "Telangana",
};

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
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
  return "Form / Application";
}

export function runValidations(
  docType: DocumentType,
  fields: ExtractedField[],
  existingDocuments: DocumentRecord[],
  currentDocId?: string,
  lineItems?: LineItem[]
): ValidationCheck[] {
  const checks: ValidationCheck[] = [];
  const findField = (keys: string[]) =>
    fields.find((f) => keys.includes(f.key));

  // 1. GSTIN format check
  const gstField = findField(["gstin", "vendor_gstin"]);
  if (gstField && gstField.value !== "Not detected") {
    const cleanGst = gstField.value.trim().toUpperCase();
    const validGst = GSTIN_REGEX.test(cleanGst);
    const stateLabel = GST_STATE_CODES[cleanGst.slice(0, 2)];
    checks.push({
      id: "val-gstin",
      label: "GSTIN format & state code",
      passed: validGst,
      note: validGst
        ? `${cleanGst} matches 15-character GSTIN specification${stateLabel ? ` (${stateLabel} ${cleanGst.slice(0, 2)})` : ""}.`
        : `${gstField.value} failed 15-character GSTIN regex check.`,
    });
  }

  // 2. PAN format check
  const panField = findField(["pan_number", "applicant_pan"]);
  if (panField && panField.value !== "Not detected") {
    const validPan = PAN_REGEX.test(panField.value.trim().toUpperCase());
    checks.push({
      id: "val-pan",
      label: "PAN format verification",
      passed: validPan,
      note: validPan
        ? `${panField.value} passes 10-character Income Tax PAN syntax.`
        : `${panField.value} does not match standard PAN syntax.`,
    });
  }

  // 3. ID masking policy check for KYC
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

  // 4. Totals reconciliation check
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

  // 5. Date not future check
  const dateField = findField(["invoice_date", "dispatch_date", "dob"]);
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

  // 6. Duplicate document reference guard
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

  // 7. Missing required fields check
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
    const docId = `doc-${Date.now().toString(36)}-${randomInt(10, 99)}`;
    const hasRealText =
      typeof request.scannedRawText === "string" &&
      request.scannedRawText.trim().length >= 20;

    // PATH 1: REAL UPLOADED DOCUMENT PARSED FROM ACTUAL FILE CONTENTS
    if (!request.samplePreset && hasRealText && request.scannedRawText) {
      const parsed = parseDocumentFromText({
        docId,
        fileName: request.fileName,
        rawText: request.scannedRawText,
        lines: request.scannedLines ?? [],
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
        parsed.lineItems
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
          detail: `Extracted ${parsed.sanitizedRawText.length} chars → ${parsed.fields.length} fields (${avgConfidence}% confidence) in ${processingSeconds}s`,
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
      };
    }

    // PATH 2: SAMPLE DOCUMENT PRESETS OR UNREADABLE/BINARY FALLBACK
    const docType = classifyDocumentType(request.fileName, request.samplePreset);
    const todayDate = nowIso.slice(0, 10);
    const processingSeconds = Number((2.4 + Math.random() * 1.4).toFixed(1));

    let fields: ExtractedField[] = [];
    let rawText = "";
    let summaryEntity = "Enterprise Partner";
    let summaryAmount: string | undefined;
    let lineItems: LineItem[] | undefined;
    let transactions: DocumentRecord["transactions"] | undefined;
    let manualMinutesEstimate = 12;

    if (docType === "Tax Invoice") {
      const vendor = pickRandom(VENDOR_POOL);
      const invNo = `INV/26-27/${randomInt(1100, 9899)}`;
      const q1 = randomInt(2, 6);
      const r1 = randomInt(14, 24) * 1000;
      const q2 = randomInt(5, 14);
      const r2 = randomInt(18, 32) * 100;
      const subTotal = q1 * r1 + q2 * r2;
      const gst = Math.round(subTotal * 0.18);
      const grandTotal = subTotal + gst;

      summaryEntity = vendor.name;
      summaryAmount = formatInr(grandTotal);
      lineItems = [
        { description: "Industrial Automation PLC Module", hsnOrCode: "85371000", qty: q1, rate: r1, amount: q1 * r1 },
        { description: "DIN-Rail Surge Protection Kit", hsnOrCode: "85363000", qty: q2, rate: r2, amount: q2 * r2 },
      ];
      fields = [
        { id: `${docId}-1`, key: "vendor_name", label: "Supplier Name", value: vendor.name, confidence: randomInt(94, 99), box: { x: 6, y: 18, w: 46, h: 9 } },
        { id: `${docId}-2`, key: "gstin", label: "Supplier GSTIN", value: vendor.gstin, confidence: randomInt(93, 99), box: { x: 6, y: 28, w: 44, h: 8 } },
        { id: `${docId}-3`, key: "invoice_number", label: "Invoice Number", value: invNo, confidence: randomInt(94, 99), box: { x: 54, y: 18, w: 40, h: 8 } },
        { id: `${docId}-4`, key: "invoice_date", label: "Invoice Date", value: todayDate, confidence: randomInt(92, 98), box: { x: 54, y: 28, w: 40, h: 8 } },
        { id: `${docId}-5`, key: "subtotal", label: "Taxable Value", value: formatInr(subTotal), confidence: randomInt(91, 97), box: { x: 52, y: 74, w: 42, h: 7 } },
        { id: `${docId}-6`, key: "cgst_sgst", label: "CGST + SGST (18%)", value: formatInr(gst), confidence: randomInt(90, 96), box: { x: 52, y: 81, w: 42, h: 7 } },
        { id: `${docId}-7`, key: "total_amount", label: "Grand Total", value: formatInr(grandTotal), confidence: randomInt(94, 99), box: { x: 52, y: 88, w: 42, h: 8 } },
      ];
      rawText = `TAX INVOICE\n${vendor.name}, ${vendor.city}\nGSTIN: ${vendor.gstin}\nInvoice No: ${invNo} | Date: ${todayDate}\n1. Industrial Automation PLC Module x ${q1} = ${formatInr(q1 * r1)}\n2. DIN-Rail Surge Protection Kit x ${q2} = ${formatInr(q2 * r2)}\nTaxable Value: ${formatInr(subTotal)}\nCGST (9%) + SGST (9%): ${formatInr(gst)}\nGrand Total: ${formatInr(grandTotal)}`;
    } else if (docType === "KYC / ID") {
      const person = pickRandom(PERSON_POOL);
      manualMinutesEstimate = 8;
      summaryEntity = person.name;
      fields = [
        { id: `${docId}-1`, key: "full_name", label: "Full Name", value: person.name, confidence: randomInt(93, 98), box: { x: 32, y: 26, w: 58, h: 9 } },
        { id: `${docId}-2`, key: "dob", label: "Date of Birth", value: person.dob, confidence: randomInt(89, 95), box: { x: 32, y: 37, w: 40, h: 8 } },
        { id: `${docId}-3`, key: "id_number", label: "Masked ID Number", value: `XXXX-XXXX-${person.suffix}`, confidence: randomInt(92, 97), box: { x: 26, y: 55, w: 50, h: 10 } },
        { id: `${docId}-4`, key: "pan_number", label: "Linked PAN", value: person.pan, confidence: randomInt(88, 94), box: { x: 32, y: 46, w: 38, h: 7 } },
        { id: `${docId}-5`, key: "address", label: "Residential Address", value: person.address, confidence: randomInt(75, 81), box: { x: 8, y: 70, w: 84, h: 18 } },
      ];
      rawText = `GOVERNMENT OF INDIA — KYC EXTRACT\nName: ${person.name}\nDOB: ${person.dob}\nID Ref: XXXX-XXXX-${person.suffix}\nPAN: ${person.pan}\nAddress: ${person.address}`;
    } else if (docType === "Purchase Order") {
      const vendor = pickRandom(VENDOR_POOL);
      const poNo = `PO-2026-${randomInt(4100, 9950)}`;
      const q1 = randomInt(4, 10);
      const r1 = randomInt(16, 28) * 1000;
      const total = q1 * r1;
      const delivery = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
      manualMinutesEstimate = 11;
      summaryEntity = vendor.name;
      summaryAmount = formatInr(total);
      lineItems = [
        { description: "Precision Sensor Assembly Kit", hsnOrCode: "90318000", qty: q1, rate: r1, amount: total },
      ];
      fields = [
        { id: `${docId}-1`, key: "po_number", label: "PO Number", value: poNo, confidence: randomInt(95, 99), box: { x: 54, y: 18, w: 40, h: 8 } },
        { id: `${docId}-2`, key: "vendor_name", label: "Vendor", value: vendor.name, confidence: randomInt(94, 99), box: { x: 6, y: 18, w: 44, h: 9 } },
        { id: `${docId}-3`, key: "vendor_gstin", label: "Vendor GSTIN", value: vendor.gstin, confidence: randomInt(93, 98), box: { x: 6, y: 28, w: 44, h: 8 } },
        { id: `${docId}-4`, key: "delivery_date", label: "Expected Delivery", value: delivery, confidence: randomInt(90, 96), box: { x: 54, y: 28, w: 40, h: 8 } },
        { id: `${docId}-5`, key: "payment_terms", label: "Payment Terms", value: "Net 30 Days", confidence: randomInt(92, 97), box: { x: 6, y: 74, w: 40, h: 8 } },
        { id: `${docId}-6`, key: "total_amount", label: "PO Value", value: formatInr(total), confidence: randomInt(95, 99), box: { x: 54, y: 86, w: 40, h: 9 } },
      ];
      rawText = `PURCHASE ORDER #${poNo}\nVendor: ${vendor.name} (GSTIN: ${vendor.gstin})\nDelivery Date: ${delivery} | Terms: Net 30 Days\nPrecision Sensor Assembly Kit x ${q1} = ${formatInr(total)}\nTotal Value: ${formatInr(total)}`;
    } else if (docType === "Bank Statement") {
      manualMinutesEstimate = 18;
      summaryEntity = "Verma Textiles India Pvt Ltd";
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
        { id: `${docId}-1`, key: "account_holder", label: "Account Holder", value: summaryEntity, confidence: 97, box: { x: 6, y: 18, w: 48, h: 8 } },
        { id: `${docId}-2`, key: "bank_name", label: "Bank & Branch", value: "ICICI Bank — Ring Road, Surat", confidence: 95, box: { x: 6, y: 27, w: 48, h: 7 } },
        { id: `${docId}-3`, key: "statement_period", label: "Statement Period", value: "01 Dec 2026 – 25 Dec 2026", confidence: 94, box: { x: 56, y: 18, w: 38, h: 8 } },
        { id: `${docId}-4`, key: "opening_balance", label: "Opening Balance", value: formatInr(opening), confidence: 95, box: { x: 56, y: 27, w: 38, h: 7 } },
        { id: `${docId}-5`, key: "closing_balance", label: "Closing Balance", value: formatInr(closing), confidence: 96, box: { x: 56, y: 86, w: 38, h: 8 } },
      ];
      rawText = `ICICI BANK STATEMENT\nHolder: ${summaryEntity}\nOpening: ${formatInr(opening)} | Closing: ${formatInr(closing)}\n5 transactions verified.`;
    } else if (docType === "Delivery Challan") {
      manualMinutesEstimate = 10;
      const vendor = pickRandom(VENDOR_POOL);
      const val = randomInt(45, 95) * 1000;
      const challanNo = `DC/26/${randomInt(5000, 9999)}`;
      summaryEntity = vendor.name;
      summaryAmount = formatInr(val);
      fields = [
        { id: `${docId}-1`, key: "challan_no", label: "Challan Number", value: challanNo, confidence: 93, box: { x: 54, y: 18, w: 40, h: 8 } },
        { id: `${docId}-2`, key: "consignor", label: "Consignor", value: vendor.name, confidence: 94, box: { x: 6, y: 18, w: 44, h: 9 } },
        { id: `${docId}-3`, key: "vehicle_no", label: "Vehicle Number", value: `MH-04-DK-${randomInt(1000, 9999)}`, confidence: 88, box: { x: 6, y: 28, w: 44, h: 8 } },
        { id: `${docId}-4`, key: "dispatch_date", label: "Dispatch Date", value: todayDate, confidence: 92, box: { x: 54, y: 28, w: 40, h: 8 } },
        { id: `${docId}-5`, key: "declared_value", label: "Declared Value", value: formatInr(val), confidence: 91, box: { x: 52, y: 85, w: 42, h: 9 } },
      ];
      rawText = `DELIVERY CHALLAN ${challanNo}\nConsignor: ${vendor.name}\nDispatch Date: ${todayDate}\nDeclared Value: ${formatInr(val)}`;
    } else if (docType === "Utility Bill") {
      manualMinutesEstimate = 7;
      const amt = randomInt(22, 65) * 1000;
      summaryEntity = "Tata Power Commercial Mumbai";
      summaryAmount = formatInr(amt);
      fields = [
        { id: `${docId}-1`, key: "provider", label: "Utility Provider", value: summaryEntity, confidence: 97, box: { x: 6, y: 18, w: 50, h: 9 } },
        { id: `${docId}-2`, key: "consumer_no", label: "Consumer Number", value: `TPC-MUM-${randomInt(100000, 999999)}`, confidence: 94, box: { x: 56, y: 18, w: 38, h: 8 } },
        { id: `${docId}-3`, key: "billing_month", label: "Billing Cycle", value: "Dec 2026", confidence: 93, box: { x: 6, y: 28, w: 44, h: 8 } },
        { id: `${docId}-4`, key: "total_amount", label: "Payable Amount", value: formatInr(amt), confidence: 96, box: { x: 54, y: 84, w: 40, h: 9 } },
      ];
      rawText = `TATA POWER COMMERCIAL BILL\nAmount Payable: ${formatInr(amt)}`;
    } else {
      manualMinutesEstimate = 15;
      const person = pickRandom(PERSON_POOL);
      const loanAmt = randomInt(12, 35) * 100000;
      summaryEntity = `${person.name.split(" ")[0]} Enterprises`;
      summaryAmount = formatInr(loanAmt);
      fields = [
        { id: `${docId}-1`, key: "applicant_business", label: "Applicant Entity", value: summaryEntity, confidence: 94, box: { x: 6, y: 18, w: 48, h: 9 } },
        { id: `${docId}-2`, key: "udyam_reg", label: "Udyam Registration", value: `UDYAM-MH-19-${randomInt(1000000, 9999999)}`, confidence: 93, box: { x: 56, y: 18, w: 38, h: 8 } },
        { id: `${docId}-3`, key: "applicant_pan", label: "Entity PAN", value: person.pan, confidence: 92, box: { x: 6, y: 28, w: 42, h: 8 } },
        { id: `${docId}-4`, key: "facility_type", label: "Application Type", value: "Business Equipment Finance", confidence: 91, box: { x: 56, y: 28, w: 38, h: 8 } },
        { id: `${docId}-5`, key: "requested_amount", label: "Requested Amount", value: formatInr(loanAmt), confidence: 95, box: { x: 52, y: 84, w: 42, h: 9 } },
      ];
      rawText = `ENTERPRISE APPLICATION FORM\nApplicant: ${summaryEntity} | PAN: ${person.pan}\nFacility: Business Equipment Finance | Requested: ${formatInr(loanAmt)}`;
    }

    const avgConfidence = Math.round(
      fields.reduce((acc, f) => acc + f.confidence, 0) / fields.length
    );

    const validations = runValidations(
      docType,
      fields,
      request.existingDocuments,
      docId,
      lineItems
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
        detail: `Classified as ${docType} (${avgConfidence}% avg confidence) in ${processingSeconds}s`,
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
    };
  }
}

export const defaultExtractor: DocumentExtractor = new HybridDocumentExtractor();
