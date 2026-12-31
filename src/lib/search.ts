import { DocumentRecord, DocumentStatus, DocumentType } from "./types";
import { parseInrAmount } from "./utils";

export interface SearchMatch {
  document: DocumentRecord;
  matchedFieldIds: string[];
  snippet: string;
  score: number;
}

interface ParsedQuery {
  minAmount?: number;
  maxAmount?: number;
  docType?: DocumentType;
  status?: DocumentStatus;
  keywords: string[];
}

function parseIndianNumber(numStr: string, unit?: string): number {
  const clean = Number(numStr.replace(/,/g, ""));
  if (!Number.isFinite(clean)) return 0;
  const u = (unit ?? "").toLowerCase();
  if (u.startsWith("lakh") || u.startsWith("lac")) return clean * 100000;
  if (u.startsWith("cr")) return clean * 10000000;
  if (u === "k") return clean * 1000;
  return clean;
}

export function parseSearchQuery(rawQuery: string): ParsedQuery {
  let working = rawQuery.trim();
  const parsed: ParsedQuery = { keywords: [] };

  // Match "above ₹1 lakh", "> 50000", "over 2 lac", "above 1,00,000"
  const aboveMatch = working.match(
    /(?:above|over|greater than|more than|>|>=)\s*₹?\s*([\d,.]+)\s*(lakh|lakhs|lac|crore|cr|k)?/i
  );
  if (aboveMatch) {
    parsed.minAmount = parseIndianNumber(aboveMatch[1], aboveMatch[2]);
    working = working.replace(aboveMatch[0], " ");
  }

  // Match "under ₹50k", "below 1 lakh", "< 50000"
  const belowMatch = working.match(
    /(?:under|below|less than|<|<=)\s*₹?\s*([\d,.]+)\s*(lakh|lakhs|lac|crore|cr|k)?/i
  );
  if (belowMatch) {
    parsed.maxAmount = parseIndianNumber(belowMatch[1], belowMatch[2]);
    working = working.replace(belowMatch[0], " ");
  }

  // Status detection
  if (/needs?\s*review/i.test(working)) {
    parsed.status = "Needs Review";
    working = working.replace(/needs?\s*review/gi, " ");
  } else if (/\bapproved\b/i.test(working)) {
    parsed.status = "Approved";
    working = working.replace(/\bapproved\b/gi, " ");
  } else if (/\brejected\b/i.test(working)) {
    parsed.status = "Rejected";
    working = working.replace(/\brejected\b/gi, " ");
  } else if (/\bprocessed\b/i.test(working)) {
    parsed.status = "Processed";
    working = working.replace(/\bprocessed\b/gi, " ");
  }

  // Document type keywords
  if (/\binvoices?\b/i.test(working)) {
    parsed.docType = "Tax Invoice";
    working = working.replace(/\binvoices?\b/gi, " ");
  } else if (/\bkyc\b|\baadhaar\b/i.test(working)) {
    parsed.docType = "KYC / ID";
    working = working.replace(/\bkyc\b|\baadhaar\b/gi, " ");
  } else if (/\b(purchase\s*orders?|po)\b/i.test(working)) {
    parsed.docType = "Purchase Order";
    working = working.replace(/\b(purchase\s*orders?|po)\b/gi, " ");
  } else if (/\bbank\s*statements?\b/i.test(working)) {
    parsed.docType = "Bank Statement";
    working = working.replace(/\bbank\s*statements?\b/gi, " ");
  } else if (/\butility\b/i.test(working)) {
    parsed.docType = "Utility Bill";
    working = working.replace(/\butility\b/gi, " ");
  } else if (/\bchallans?\b/i.test(working)) {
    parsed.docType = "Delivery Challan";
    working = working.replace(/\bchallans?\b/gi, " ");
  } else if (/\bloan\b|\bforms?\b|\bapplications?\b/i.test(working)) {
    parsed.docType = "Form / Application";
    working = working.replace(/\bloan\b|\bforms?\b|\bapplications?\b/gi, " ");
  } else if (/\bcontracts?\b|\blegal\b|\bnda\b|\blease\b/i.test(working)) {
    parsed.docType = "Contract / Legal";
    working = working.replace(/\bcontracts?\b|\blegal\b|\bnda\b|\blease\b/gi, " ");
  } else if (/\bresumes?\b|\bcv\b/i.test(working)) {
    parsed.docType = "Resume / CV";
    working = working.replace(/\bresumes?\b|\bcv\b/gi, " ");
  } else if (/\bmedical\b|\blab\b/i.test(working)) {
    parsed.docType = "Medical Report";
    working = working.replace(/\bmedical\b|\blab\b/gi, " ");
  }

  const stopWords = new Set(["gstin", "with", "for", "and", "the", "of", "in", "by", "show", "find", "all"]);
  const rawTokens = working
    .toLowerCase()
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  // Keep tokens like "gstin" only if there are no other specific identifiers, or keep specific identifiers
  parsed.keywords = rawTokens.filter((t) => !stopWords.has(t));
  if (parsed.keywords.length === 0 && rawTokens.includes("gstin")) {
    parsed.keywords = ["gstin"];
  }

  return parsed;
}

export function searchDocuments(
  documents: DocumentRecord[],
  query: string
): SearchMatch[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return documents.map((doc) => ({
      document: doc,
      matchedFieldIds: [],
      snippet: `${doc.summaryEntity}${doc.summaryAmount ? ` · ${doc.summaryAmount}` : ""}`,
      score: 1,
    }));
  }

  const parsed = parseSearchQuery(trimmed);
  const results: SearchMatch[] = [];

  for (const doc of documents) {
    if (parsed.docType && doc.type !== parsed.docType) continue;
    if (parsed.status && doc.status !== parsed.status) continue;

    // Extract document amount if numerical filter applies
    const docAmountNum = doc.summaryAmount ? parseInrAmount(doc.summaryAmount) : null;
    if (parsed.minAmount !== undefined) {
      if (docAmountNum === null || docAmountNum < parsed.minAmount) continue;
    }
    if (parsed.maxAmount !== undefined) {
      if (docAmountNum === null || docAmountNum > parsed.maxAmount) continue;
    }

    const matchedFieldIds: string[] = [];
    let score = 0;

    if (parsed.docType) score += 10;
    if (parsed.status) score += 10;
    if (parsed.minAmount !== undefined || parsed.maxAmount !== undefined) {
      score += 12;
      const amtField = doc.fields.find((f) =>
        ["total_amount", "requested_amount", "closing_balance", "declared_value"].includes(f.key)
      );
      if (amtField) matchedFieldIds.push(amtField.id);
    }

    if (parsed.keywords.length > 0) {
      let allKeywordsMatched = true;
      for (const kw of parsed.keywords) {
        let kwFound = false;

        if (
          doc.fileName.toLowerCase().includes(kw) ||
          doc.summaryEntity.toLowerCase().includes(kw) ||
          doc.type.toLowerCase().includes(kw)
        ) {
          kwFound = true;
          score += 6;
        }

        for (const f of doc.fields) {
          if (
            f.value.toLowerCase().includes(kw) ||
            f.label.toLowerCase().includes(kw)
          ) {
            kwFound = true;
            if (!matchedFieldIds.includes(f.id)) {
              matchedFieldIds.push(f.id);
            }
            score += 8;
          }
        }

        if (doc.rawText.toLowerCase().includes(kw)) {
          kwFound = true;
          score += 3;
        }

        if (!kwFound) {
          allKeywordsMatched = false;
        }
      }

      if (!allKeywordsMatched) continue;
    }

    // Build concise highlighted snippet
    let snippet = `${doc.summaryEntity}${doc.summaryAmount ? ` · ${doc.summaryAmount}` : ""}`;
    if (matchedFieldIds.length > 0) {
      const matchedLabels = doc.fields
        .filter((f) => matchedFieldIds.includes(f.id))
        .map((f) => `${f.label}: ${f.value}`)
        .slice(0, 2)
        .join(" • ");
      if (matchedLabels) snippet = matchedLabels;
    } else if (parsed.keywords.length > 0) {
      const firstMatchLine = doc.rawText
        .split("\n")
        .find((line) => parsed.keywords.some((kw) => line.toLowerCase().includes(kw)));
      if (firstMatchLine) snippet = firstMatchLine;
    }

    results.push({
      document: doc,
      matchedFieldIds,
      snippet,
      score: Math.max(score, 1),
    });
  }

  return results.sort((a, b) => b.score - a.score);
}

export const SEARCH_PRESETS = [
  "invoices above ₹1 lakh",
  "GSTIN 23AAKCS",
  "KYC needs review",
  "Purchase Order approved",
  "HDFC closing balance",
];
