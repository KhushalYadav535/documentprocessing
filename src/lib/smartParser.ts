import {
  BoundingBoxHint,
  CustomSchemaDef,
  CustomSchemaFieldType,
  DocumentType,
  ExtractedField,
  LineItem,
} from "./types";
import type { ScannedLine } from "./fileScanner";

const GSTIN_STRICT_REGEX = /\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}\b/g;
const PAN_STRICT_REGEX = /\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/g;
const AADHAAR_12_REGEX = /\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b/g;
const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE_REGEX = /(?:\+91[\s-]?)?[6-9]\d{9}\b|\+\d{1,3}[\s-]?\d{6,12}\b/;

export function redactSensitiveIds(text: string): string {
  return text.replace(AADHAAR_12_REGEX, (full, _g1, _g2, g3, offset) => {
    const windowText = text
      .slice(Math.max(0, offset - 45), offset + full.length + 25)
      .toLowerCase();
    if (
      /(aadhaar|aadhar|uidai|vid|kyc|enrol|id\s*no|card)/.test(windowText) ||
      /[\s-]/.test(full)
    ) {
      return `XXXX-XXXX-${g3}`;
    }
    return full;
  });
}

export function classifyFromContent(rawText: string, fileName: string): DocumentType {
  const combined = `${fileName}\n${rawText}`.toLowerCase();

  if (
    /(tax\s*invoice|gstin|cgst|sgst|igst|hsn|sac\b|bill\s*to|invoice\s*(?:no|#|number))/.test(
      combined
    )
  ) {
    return "Tax Invoice";
  }
  if (
    /(purchase\s*order|p\.?o\.?\s*(?:no|#|number)|ship\s*to|delivery\s*schedule)/.test(
      combined
    )
  ) {
    return "Purchase Order";
  }
  if (
    /(opening\s*balance|closing\s*balance|statement\s*of\s*account|ifsc|neft|rtgs|imps|ledger)/.test(
      combined
    )
  ) {
    return "Bank Statement";
  }
  if (
    /(aadhaar|aadhar|uidai|permanent\s*account|income\s*tax\s*department|passport|date\s*of\s*birth|kyc)/.test(
      combined
    )
  ) {
    return "KYC / ID";
  }
  if (
    /(delivery\s*challan|challan\s*no|vehicle\s*(?:no|number)|lorry|consignor|dispatch)/.test(
      combined
    )
  ) {
    return "Delivery Challan";
  }
  if (
    /(electricity|bescom|tata\s*power|kwh|meter\s*no|consumer\s*no|utility|water\s*bill|broadband)/.test(
      combined
    )
  ) {
    return "Utility Bill";
  }
  if (
    /(non[\s-]*disclosure|confidentiality|indemnif|termination|governing\s*law|master\s*service\s*agreement|lessor|lessee|witnesseth|hereinafter|agreement|contract)/.test(
      combined
    )
  ) {
    return "Contract / Legal";
  }
  if (
    /(curriculum\s*vitae|resume|work\s*experience|technical\s*skills|education|b\.?tech|m\.?tech|linkedin\.com|github\.com)/.test(
      combined
    )
  ) {
    return "Resume / CV";
  }
  if (
    /(pathology|hemoglobin|cholesterol|glucose|reference\s*range|laboratory|diagnostic|patient\s*name|specimen|cbc|thyroid|hb1ac)/.test(
      combined
    )
  ) {
    return "Medical Report";
  }

  if (/(invoice|inv|gst)/.test(fileName.toLowerCase())) return "Tax Invoice";
  if (/(kyc|aadhaar|pan|id)/.test(fileName.toLowerCase())) return "KYC / ID";
  if (/(po|purchase)/.test(fileName.toLowerCase())) return "Purchase Order";
  if (/(bank|statement)/.test(fileName.toLowerCase())) return "Bank Statement";
  if (/(challan|dc)/.test(fileName.toLowerCase())) return "Delivery Challan";
  if (/(utility|bill)/.test(fileName.toLowerCase())) return "Utility Bill";
  if (/(contract|nda|agreement|lease|msa)/.test(fileName.toLowerCase()))
    return "Contract / Legal";
  if (/(resume|cv|profile)/.test(fileName.toLowerCase())) return "Resume / CV";
  if (/(lab|medical|report|blood|diagnostic)/.test(fileName.toLowerCase()))
    return "Medical Report";
  return "Form / Application";
}

function findLineBox(lines: ScannedLine[], needle: string): BoundingBoxHint | undefined {
  if (!needle || needle === "Not detected") return undefined;
  const cleanNeedle = needle.replace(/[₹,$€\s]/g, "").toLowerCase();
  if (cleanNeedle.length < 2) return undefined;
  for (const line of lines) {
    if (!line.box) continue;
    const cleanLine = line.text.replace(/[₹,$€\s]/g, "").toLowerCase();
    if (
      cleanLine.includes(cleanNeedle) ||
      line.text.toLowerCase().includes(needle.toLowerCase())
    ) {
      return line.box;
    }
  }
  return undefined;
}

function detectCurrencySymbol(rawText: string): "₹" | "$" | "€" | "£" {
  if (/[₹]|(?:\b(?:rs\.?|inr)\b)/i.test(rawText)) return "₹";
  if (/€|\bEUR\b/i.test(rawText)) return "€";
  if (/£|\bGBP\b/i.test(rawText)) return "£";
  if (/\$|\bUSD\b/i.test(rawText)) return "$";
  return "₹";
}

function formatMoney(num: number, symbol: string): string {
  if (symbol === "₹") {
    return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(num)}`;
  }
  return `${symbol}${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(num)}`;
}

function parseNumericToken(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function extractAmountsNearLabels(
  lines: ScannedLine[],
  labelRegex: RegExp
): { raw: string; num: number; lineText: string } | null {
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i].text;
    if (!labelRegex.test(text)) continue;

    const matches = Array.from(
      text.matchAll(
        /(?:₹|Rs\.?|INR|\$|€|£)?\s*([\d]{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d{3,}(?:\.\d{1,2})?)/gi
      )
    );
    if (matches.length > 0) {
      const last = matches[matches.length - 1];
      const num = parseNumericToken(last[1]);
      if (num !== null) {
        return { raw: last[0].trim(), num, lineText: text };
      }
    }

    if (i + 1 < lines.length) {
      const nextMatches = Array.from(
        lines[i + 1].text.matchAll(
          /(?:₹|Rs\.?|INR|\$|€|£)?\s*([\d]{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d{3,}(?:\.\d{1,2})?)/gi
        )
      );
      if (nextMatches.length > 0) {
        const first = nextMatches[0];
        const num = parseNumericToken(first[1]);
        if (num !== null) {
          return { raw: first[0].trim(), num, lineText: lines[i + 1].text };
        }
      }
    }
  }
  return null;
}

function extractDateString(
  rawText: string,
  lines: ScannedLine[]
): { value: string; confidence: number } | null {
  const datePattern =
    /\b(\d{4}[-/]\d{2}[-/]\d{2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\s,.-]+\d{2,4})\b/i;

  for (const l of lines) {
    if (
      /(invoice\s*date|po\s*date|order\s*date|dated?|bill\s*date|issue\s*date|effective\s*date|report\s*date|dob|date\s*of\s*birth)/i.test(
        l.text
      )
    ) {
      const m = l.text.match(datePattern);
      if (m) return { value: m[1].trim(), confidence: 95 };
    }
  }

  const anyMatch = rawText.match(datePattern);
  if (anyMatch) return { value: anyMatch[1].trim(), confidence: 88 };
  return null;
}

function extractEntityName(
  lines: ScannedLine[],
  docType: DocumentType,
  fileName: string
): { value: string; confidence: number } {
  const labelPatterns =
    docType === "KYC / ID" || docType === "Resume / CV"
      ? [/(?:name|applicant\s*name|candidate|holder)\s*[:\-]\s*([A-Za-z][A-Za-z\s.]{2,42})/i]
      : docType === "Medical Report"
      ? [/(?:patient\s*name|patient|name)\s*[:\-]\s*([A-Za-z][A-Za-z\s.]{2,42})/i]
      : docType === "Contract / Legal"
      ? [/(?:between|party|counterparty|client|vendor|company)\s*[:\-]\s*([A-Za-z0-9&.,'\-\s]{3,55})/i]
      : docType === "Bank Statement"
      ? [/(?:account\s*holder|customer\s*name|account\s*name|name)\s*[:\-]\s*([A-Za-z0-9&.,\s]{3,50})/i]
      : [
          /(?:supplier|vendor|sold\s*by|billed\s*by|from|consignor|company|issuer)\s*[:\-]\s*([A-Za-z0-9&.,'\-\s]{3,55})/i,
        ];

  for (const l of lines) {
    for (const pat of labelPatterns) {
      const m = l.text.match(pat);
      if (m && m[1]) {
        const candidate = m[1].split(/\s{2,}|\|/)[0].trim();
        if (candidate.length >= 3 && !/^(date|gstin|invoice|page|bill)/i.test(candidate)) {
          return { value: candidate, confidence: 94 };
        }
      }
    }
  }

  const noiseRegex =
    /^(tax\s*invoice|invoice|purchase\s*order|original|duplicate|triplicate|delivery\s*challan|statement|page\s*\d|gstin|pan\b|date|bill\s*to|ship\s*to|to\b|government\s*of\s*india|curriculum\s*vitae|resume|laboratory\s*report)/i;
  for (const l of lines.slice(0, 12)) {
    const seg = l.text.split(/\s{2,}|\|/)[0].trim();
    if (seg.length < 4 || seg.length > 62) continue;
    if (noiseRegex.test(seg)) continue;
    if (/^\d+[\s\d\/-]*$/.test(seg)) continue;

    if (
      /(pvt|ltd|llp|inc|corp|traders|logistics|healthcare|diagnostics|solutions|systems|enterprises|industries|services|technologies|bank|co\.?)\b/i.test(
        seg
      )
    ) {
      return { value: seg, confidence: 91 };
    }
  }

  for (const l of lines.slice(0, 8)) {
    const seg = l.text.split(/\s{2,}|\|/)[0].trim();
    if (
      seg.length >= 4 &&
      seg.length <= 50 &&
      !noiseRegex.test(seg) &&
      /[A-Za-z]{3,}/.test(seg) &&
      !/^(gstin|tel|phone|email|http|www)/i.test(seg)
    ) {
      return { value: seg, confidence: 84 };
    }
  }

  const baseName = fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  return { value: baseName || "Uploaded Document", confidence: 72 };
}

function extractRefNumber(
  lines: ScannedLine[],
  docType: DocumentType
): { label: string; key: string; value: string; confidence: number } {
  const specs =
    docType === "Purchase Order"
      ? [
          {
            regex: /(?:p\.?o\.?\s*(?:no\.?|number|#)|purchase\s*order\s*(?:no\.?|#))\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\/\-_]{2,24})/i,
            label: "PO Number",
            key: "po_number",
          },
        ]
      : docType === "Delivery Challan"
      ? [
          {
            regex: /(?:challan\s*(?:no\.?|number|#)|dc\s*(?:no\.?|#))\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\/\-_]{2,24})/i,
            label: "Challan Number",
            key: "challan_no",
          },
        ]
      : [
          {
            regex: /(?:invoice\s*(?:no\.?|number|#)|inv\.?\s*(?:no\.?|#)|bill\s*(?:no\.?|number|#)|receipt\s*(?:no\.?|#))\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\/\-_]{2,26})/i,
            label: "Invoice Number",
            key: "invoice_number",
          },
          {
            regex: /(?:ref(?:erence)?\s*(?:no\.?|#)|document\s*(?:id|no\.?)|order\s*(?:no\.?|#))\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\/\-_]{2,26})/i,
            label: "Reference Number",
            key: "invoice_number",
          },
        ];

  for (const l of lines) {
    for (const sp of specs) {
      const m = l.text.match(sp.regex);
      if (m && m[1] && !/^(date|page|gstin|amount|total)$/i.test(m[1])) {
        return { label: sp.label, key: sp.key, value: m[1].trim(), confidence: 96 };
      }
    }
  }

  return {
    label:
      docType === "Purchase Order"
        ? "PO Number"
        : docType === "Delivery Challan"
        ? "Challan Number"
        : "Invoice / Ref No.",
    key:
      docType === "Purchase Order"
        ? "po_number"
        : docType === "Delivery Challan"
        ? "challan_no"
        : "invoice_number",
    value: "Not detected",
    confidence: 68,
  };
}

function extractLineItems(lines: ScannedLine[]): LineItem[] {
  const items: LineItem[] = [];
  for (const l of lines) {
    if (
      /(subtotal|sub-total|grand\s*total|total\s*amount|cgst|sgst|igst|taxable|balance|opening|closing)/i.test(
        l.text
      )
    ) {
      continue;
    }
    const rowMatch = l.text.match(
      /^(?:\d+[.)]\s*)?([A-Za-z][A-Za-z0-9\s\-&(),\/]{4,48}?)\s+(\d{4,8})?\s*(\d{1,4})\s+(?:₹|Rs\.?|\$|€)?\s*([\d,]+(?:\.\d{1,2})?)\s+(?:₹|Rs\.?|\$|€)?\s*([\d,]+(?:\.\d{1,2})?)$/i
    );
    if (rowMatch) {
      const qty = Number(rowMatch[3]);
      const rate = parseNumericToken(rowMatch[4]);
      const amt = parseNumericToken(rowMatch[5]);
      if (qty > 0 && rate !== null && amt !== null) {
        items.push({
          description: rowMatch[1].trim(),
          hsnOrCode: rowMatch[2],
          qty,
          rate,
          amount: amt,
        });
      }
    }
    if (items.length >= 6) break;
  }
  return items;
}

function extractValueByFieldType(
  rawText: string,
  lines: ScannedLine[],
  label: string,
  hints: string,
  fieldType: CustomSchemaFieldType,
  currency: string
): { value: string; confidence: number } {
  const cueList = [
    label,
    ...hints
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  ];

  const escapedCues = cueList
    .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .filter(Boolean);
  const cueRegex = new RegExp(`(?:${escapedCues.join("|")})`, "i");

  if (fieldType === "currency") {
    const hit = extractAmountsNearLabels(lines, cueRegex);
    if (hit) return { value: formatMoney(hit.num, currency), confidence: 93 };
    return { value: "Not detected", confidence: 66 };
  }

  if (fieldType === "date") {
    const datePattern =
      /\b(\d{4}[-/]\d{2}[-/]\d{2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\s,.-]+\d{2,4})\b/i;
    for (let i = 0; i < lines.length; i++) {
      if (cueRegex.test(lines[i].text)) {
        const m = lines[i].text.match(datePattern);
        if (m) return { value: m[1].trim(), confidence: 94 };
        if (i + 1 < lines.length) {
          const m2 = lines[i + 1].text.match(datePattern);
          if (m2) return { value: m2[1].trim(), confidence: 88 };
        }
      }
    }
    const anyDate = extractDateString(rawText, lines);
    if (anyDate) return { value: anyDate.value, confidence: 79 };
    return { value: "Not detected", confidence: 66 };
  }

  if (fieldType === "contact") {
    for (const l of lines) {
      if (cueRegex.test(l.text)) {
        const email = l.text.match(EMAIL_REGEX);
        if (email) return { value: email[0], confidence: 96 };
        const phone = l.text.match(PHONE_REGEX);
        if (phone) return { value: phone[0].trim(), confidence: 94 };
      }
    }
    const anyEmail = rawText.match(EMAIL_REGEX);
    if (anyEmail && /email|mail/i.test(cueList.join(" "))) {
      return { value: anyEmail[0], confidence: 92 };
    }
    const anyPhone = rawText.match(PHONE_REGEX);
    if (anyPhone && /phone|mobile|tel|contact/i.test(cueList.join(" "))) {
      return { value: anyPhone[0].trim(), confidence: 90 };
    }
  }

  if (fieldType === "identifier") {
    const idRegex = new RegExp(
      `(?:${escapedCues.join("|")})\\s*(?:no\\.?|number|#|:)?\\s*[:\\-#]?\\s*([A-Z0-9][A-Z0-9\\/_\\-]{2,28})`,
      "i"
    );
    for (const l of lines) {
      const m = l.text.match(idRegex);
      if (m && m[1]) return { value: m[1].trim(), confidence: 94 };
    }
  }

  // Generic label: value or tabular split or next-line extraction
  const colonRegex = new RegExp(
    `(?:${escapedCues.join("|")})\\s*[:\\-–]\\s*(.{2,90})`,
    "i"
  );
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].text;
    const cm = t.match(colonRegex);
    if (cm && cm[1]) {
      const cleaned = cm[1].split(/\s{3,}|\|/)[0].trim();
      if (cleaned.length >= 2) return { value: cleaned, confidence: 92 };
    }

    if (cueRegex.test(t)) {
      const parts = t.split(/\s{2,}|\|/).map((p) => p.trim()).filter(Boolean);
      const cueIdx = parts.findIndex((p) => cueRegex.test(p));
      if (cueIdx >= 0 && cueIdx + 1 < parts.length) {
        return { value: parts[cueIdx + 1], confidence: 86 };
      }
      if (i + 1 < lines.length && lines[i + 1].text.length <= 90) {
        return { value: lines[i + 1].text.trim(), confidence: 80 };
      }
    }
  }

  return { value: "Not detected", confidence: 65 };
}

export interface SmartParseInput {
  docId: string;
  fileName: string;
  rawText: string;
  lines: ScannedLine[];
  customSchema?: CustomSchemaDef;
}

export interface SmartParseOutput {
  docType: DocumentType;
  fields: ExtractedField[];
  summaryEntity: string;
  summaryAmount?: string;
  lineItems?: LineItem[];
  sanitizedRawText: string;
  customSchemaName?: string;
}

export function parseDocumentFromText(input: SmartParseInput): SmartParseOutput {
  const sanitizedRawText = redactSensitiveIds(input.rawText);
  const sanitizedLines: ScannedLine[] = input.lines.map((l) => ({
    ...l,
    text: redactSensitiveIds(l.text),
  }));

  const currency = detectCurrencySymbol(sanitizedRawText);

  // PATH A: USER SELECTED A CUSTOM SCHEMA ("EXTRACT ANYTHING")
  if (input.customSchema) {
    const fields: ExtractedField[] = [];
    let seq = 1;
    let summaryAmount: string | undefined;
    let summaryEntity = "";

    for (const def of input.customSchema.fields) {
      const hit = extractValueByFieldType(
        sanitizedRawText,
        sanitizedLines,
        def.label,
        def.hints,
        def.type,
        currency
      );
      if (!summaryEntity && def.type === "text" && hit.value !== "Not detected") {
        summaryEntity = hit.value;
      }
      if (!summaryAmount && def.type === "currency" && hit.value !== "Not detected") {
        summaryAmount = hit.value;
      }
      fields.push({
        id: `${input.docId}-${seq++}`,
        key: def.key,
        label: def.label,
        value: hit.value,
        confidence: hit.confidence,
        box: findLineBox(sanitizedLines, hit.value),
      });
    }

    if (!summaryEntity) {
      summaryEntity = extractEntityName(sanitizedLines, "Custom Schema", input.fileName).value;
    }

    return {
      docType: "Custom Schema",
      fields,
      summaryEntity,
      summaryAmount,
      sanitizedRawText,
      customSchemaName: input.customSchema.name,
    };
  }

  // PATH B: AUTO-CLASSIFIED UNIVERSAL DOCUMENT TYPES
  const docType = classifyFromContent(sanitizedRawText, input.fileName);
  const entity = extractEntityName(sanitizedLines, docType, input.fileName);
  const fields: ExtractedField[] = [];
  let fieldSeq = 1;

  const pushField = (
    key: string,
    label: string,
    value: string,
    confidence: number
  ) => {
    fields.push({
      id: `${input.docId}-${fieldSeq++}`,
      key,
      label,
      value,
      confidence,
      box: findLineBox(sanitizedLines, value),
    });
  };

  if (docType === "Contract / Legal") {
    const party = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Counterparty",
      "party, second party, client, vendor, lessee, between",
      "text",
      currency
    );
    const effDate = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Effective Date",
      "effective date, commencement, dated, executed on",
      "date",
      currency
    );
    const term = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Contract Term / Notice",
      "term, duration, validity, notice period, lock-in",
      "text",
      currency
    );
    const law = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Governing Law / Jurisdiction",
      "governing law, jurisdiction, courts at, arbitration",
      "text",
      currency
    );
    const contractVal = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Contract Value / Fee",
      "contract value, total fee, monthly rent, consideration, fee",
      "currency",
      currency
    );

    const resolvedEntity = party.value !== "Not detected" ? party.value : entity.value;
    pushField("counterparty", "Counterparty / Entity", resolvedEntity, party.value !== "Not detected" ? party.confidence : entity.confidence);
    pushField("effective_date", "Effective Date", effDate.value, effDate.confidence);
    pushField("contract_term", "Term / Notice Period", term.value, term.confidence);
    pushField("governing_law", "Governing Law", law.value, law.confidence);
    pushField("total_amount", "Contract Value", contractVal.value, contractVal.confidence);

    return {
      docType,
      fields,
      summaryEntity: resolvedEntity,
      summaryAmount: contractVal.value !== "Not detected" ? contractVal.value : undefined,
      sanitizedRawText,
    };
  }

  if (docType === "Resume / CV") {
    const email = sanitizedRawText.match(EMAIL_REGEX)?.[0] ?? "Not detected";
    const phone = sanitizedRawText.match(PHONE_REGEX)?.[0]?.trim() ?? "Not detected";
    const expMatch = sanitizedRawText.match(/(\d+(?:\.\d+)?\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp))/i);
    const skills = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Skills",
      "skills, technical skills, technologies, stack",
      "text",
      currency
    );
    const edu = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Education",
      "education, degree, university, college, b.tech, m.tech, mba",
      "text",
      currency
    );

    pushField("candidate_name", "Candidate Name", entity.value, entity.confidence);
    pushField("email", "Email Address", email, email !== "Not detected" ? 97 : 68);
    pushField("phone", "Phone Number", phone, phone !== "Not detected" ? 95 : 68);
    pushField("experience", "Experience", expMatch ? expMatch[1] : "Not detected", expMatch ? 91 : 70);
    pushField("education", "Education", edu.value, edu.confidence);
    pushField("skills", "Core Skills", skills.value, skills.confidence);

    return {
      docType,
      fields,
      summaryEntity: entity.value,
      sanitizedRawText,
    };
  }

  if (docType === "Medical Report") {
    const lab = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Diagnostic Lab",
      "diagnostics, laboratory, pathology, hospital, clinic",
      "text",
      currency
    );
    const rDate = extractDateString(sanitizedRawText, sanitizedLines);
    const doctor = extractValueByFieldType(
      sanitizedRawText,
      sanitizedLines,
      "Referring Doctor",
      "ref by, referred by, dr., consultant, physician",
      "text",
      currency
    );
    const abnormalLines = sanitizedLines
      .filter((l) => /\b(high|low|abnormal|elevated|positive|borderline)\b/i.test(l.text))
      .slice(0, 2)
      .map((l) => l.text)
      .join(" | ");

    pushField("patient_name", "Patient Name", entity.value, entity.confidence);
    pushField("lab_name", "Diagnostic Lab", lab.value, lab.confidence);
    pushField("report_date", "Report Date", rDate?.value ?? "Not detected", rDate?.confidence ?? 70);
    pushField("doctor_name", "Referring Physician", doctor.value, doctor.confidence);
    pushField(
      "flagged_markers",
      "Flagged Markers",
      abnormalLines || "Within normal reference limits",
      abnormalLines ? 89 : 84
    );

    return {
      docType,
      fields,
      summaryEntity: entity.value,
      sanitizedRawText,
    };
  }

  if (docType === "KYC / ID") {
    pushField("full_name", "Full Name", entity.value, entity.confidence);

    const dateMatch = extractDateString(sanitizedRawText, sanitizedLines);
    pushField(
      "dob",
      "Date of Birth",
      dateMatch?.value ?? "Not detected",
      dateMatch?.confidence ?? 69
    );

    const maskedMatch = sanitizedRawText.match(/XXXX-XXXX-\d{4}/);
    if (maskedMatch) {
      pushField("id_number", "Masked ID Number", maskedMatch[0], 96);
    }

    const panMatches = sanitizedRawText.toUpperCase().match(PAN_STRICT_REGEX);
    if (panMatches && panMatches.length > 0) {
      pushField("pan_number", "PAN Number", panMatches[0], 97);
    }

    const addrLine = sanitizedLines.find((l) =>
      /(address|pin\s*:?\s*\d{6}|\b\d{6}\b)/i.test(l.text)
    );
    pushField(
      "address",
      "Address / Location",
      addrLine ? addrLine.text.replace(/^address\s*[:\-]\s*/i, "") : "Not detected",
      addrLine ? 83 : 68
    );

    return {
      docType,
      fields,
      summaryEntity: entity.value,
      sanitizedRawText,
    };
  }

  if (docType === "Bank Statement") {
    pushField("account_holder", "Account Holder", entity.value, entity.confidence);

    const ifscMatch = sanitizedRawText.toUpperCase().match(/\b[A-Z]{4}0[A-Z0-9]{6}\b/);
    if (ifscMatch) {
      pushField("ifsc", "IFSC Code", ifscMatch[0], 96);
    }

    const opening = extractAmountsNearLabels(sanitizedLines, /opening\s*balance/i);
    if (opening) {
      pushField("opening_balance", "Opening Balance", formatMoney(opening.num, currency), 93);
    }

    const closing = extractAmountsNearLabels(
      sanitizedLines,
      /closing\s*balance|available\s*balance/i
    );
    const closingStr = closing ? formatMoney(closing.num, currency) : "Not detected";
    pushField("closing_balance", "Closing Balance", closingStr, closing ? 94 : 70);

    return {
      docType,
      fields,
      summaryEntity: entity.value,
      summaryAmount: closing ? closingStr : undefined,
      sanitizedRawText,
    };
  }

  // Tax Invoice / Purchase Order / Utility / Challan / Form
  const entityKey =
    docType === "Purchase Order" || docType === "Tax Invoice"
      ? "vendor_name"
      : docType === "Delivery Challan"
      ? "consignor"
      : "applicant_business";
  const entityLabel =
    docType === "Tax Invoice"
      ? "Supplier Name"
      : docType === "Purchase Order"
      ? "Vendor"
      : docType === "Delivery Challan"
      ? "Consignor"
      : "Entity / Issuer";

  pushField(entityKey, entityLabel, entity.value, entity.confidence);

  const gstMatches = sanitizedRawText.toUpperCase().match(GSTIN_STRICT_REGEX);
  if (gstMatches && gstMatches.length > 0) {
    pushField(
      docType === "Purchase Order" ? "vendor_gstin" : "gstin",
      docType === "Purchase Order" ? "Vendor GSTIN" : "Supplier GSTIN",
      gstMatches[0],
      98
    );
  } else {
    const labeledGst = sanitizedRawText.match(
      /gstin\s*(?:no\.?|#|:)?\s*[:\-]?\s*([A-Z0-9]{10,18})/i
    );
    if (labeledGst) {
      pushField("gstin", "Supplier GSTIN", labeledGst[1].toUpperCase(), 84);
    }
  }

  const panMatches = sanitizedRawText.toUpperCase().match(PAN_STRICT_REGEX);
  if (panMatches && panMatches.length > 0 && !gstMatches?.[0]?.includes(panMatches[0])) {
    pushField("applicant_pan", "Entity PAN", panMatches[0], 96);
  }

  const ref = extractRefNumber(sanitizedLines, docType);
  pushField(ref.key, ref.label, ref.value, ref.confidence);

  const dateHit = extractDateString(sanitizedRawText, sanitizedLines);
  pushField(
    docType === "Delivery Challan" ? "dispatch_date" : "invoice_date",
    docType === "Purchase Order" ? "Order / Delivery Date" : "Document Date",
    dateHit?.value ?? "Not detected",
    dateHit?.confidence ?? 69
  );

  const subtotal = extractAmountsNearLabels(
    sanitizedLines,
    /\b(sub[\s-]*total|taxable\s*(?:value|amount)|basic\s*amount|net\s*before\s*tax)\b/i
  );
  if (subtotal) {
    pushField("subtotal", "Taxable Value", formatMoney(subtotal.num, currency), 93);
  }

  const taxAmt = extractAmountsNearLabels(
    sanitizedLines,
    /\b(total\s*tax|cgst|sgst|igst|gst\s*amount|vat)\b/i
  );
  if (taxAmt) {
    const cgst = extractAmountsNearLabels(sanitizedLines, /\bcgst\b/i);
    const sgst = extractAmountsNearLabels(sanitizedLines, /\bsgst\b/i);
    const combinedTax =
      cgst && sgst && cgst.lineText !== sgst.lineText
        ? cgst.num + sgst.num
        : cgst && sgst && cgst.lineText === sgst.lineText
        ? cgst.num
        : taxAmt.num;
    pushField("cgst_sgst", "Tax (GST / CGST+SGST)", formatMoney(combinedTax, currency), 91);
  }

  let grandTotal = extractAmountsNearLabels(
    sanitizedLines,
    /\b(grand\s*total|total\s*invoice|invoice\s*total|total\s*amount|amount\s*payable|net\s*payable|total\s*payable|amount\s*due|total\s*value)\b/i
  );

  if (!grandTotal) {
    const bottomLines = sanitizedLines.slice(Math.floor(sanitizedLines.length * 0.45));
    grandTotal = extractAmountsNearLabels(bottomLines, /\btotal\b/i);
  }

  if (!grandTotal) {
    const bottomText = sanitizedLines
      .slice(Math.floor(sanitizedLines.length * 0.45))
      .map((l) => l.text)
      .join("\n");
    const currencyMatches = Array.from(
      bottomText.matchAll(/(?:₹|Rs\.?|INR|\$|€|£)\s*([\d,]+(?:\.\d{1,2})?)/gi)
    );
    let maxVal = 0;
    for (const m of currencyMatches) {
      const n = parseNumericToken(m[1]);
      if (n && n > maxVal) maxVal = n;
    }
    if (maxVal > 0) {
      grandTotal = { raw: String(maxVal), num: maxVal, lineText: "" };
    }
  }

  const summaryAmount = grandTotal ? formatMoney(grandTotal.num, currency) : undefined;
  pushField(
    "total_amount",
    "Grand Total",
    summaryAmount ?? "Not detected",
    grandTotal ? 95 : 70
  );

  const lineItems = extractLineItems(sanitizedLines);

  return {
    docType,
    fields,
    summaryEntity: entity.value,
    summaryAmount,
    lineItems: lineItems.length > 0 ? lineItems : undefined,
    sanitizedRawText,
  };
}
