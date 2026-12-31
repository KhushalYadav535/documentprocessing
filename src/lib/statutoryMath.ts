// Pure deterministic Indian statutory checksums, decoders & entity classifiers (zero API cost).

export const GST_STATE_CODES: Record<string, string> = {
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra & Nagar Haveli and Daman & Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman & Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
};

const PAN_ENTITY_MAP: Record<string, string> = {
  P: "Individual / Person",
  C: "Company",
  F: "Partnership Firm / LLP",
  H: "Hindu Undivided Family (HUF)",
  A: "Association of Persons (AOP)",
  B: "Body of Individuals (BOI)",
  T: "Trust",
  G: "Government",
  L: "Local Authority",
  J: "Artificial Juridical Person",
};

const BANK_IFSC_PREFIXES: Record<string, string> = {
  HDFC: "HDFC Bank",
  ICIC: "ICICI Bank",
  SBIN: "State Bank of India",
  UTIB: "Axis Bank",
  KKBK: "Kotak Mahindra Bank",
  BARB: "Bank of Baroda",
  PUNB: "Punjab National Bank",
  CNRB: "Canara Bank",
  IDFB: "IDFC FIRST Bank",
  YESB: "YES Bank",
  INDB: "IndusInd Bank",
  UBIN: "Union Bank of India",
};

const GSTIN_BASE36_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const GSTIN_FORMAT_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const PAN_FORMAT_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const IFSC_FORMAT_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/**
 * Computes official Indian GSTN Modulo-36 weighted check digit for the first 14 characters.
 */
export function computeGstinCheckDigit(first14: string): string {
  const clean = first14.trim().toUpperCase().slice(0, 14);
  if (clean.length !== 14) return "";
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const codePoint = GSTIN_BASE36_CHARS.indexOf(clean[i]);
    if (codePoint < 0) return "";
    const factor = i % 2 === 0 ? 1 : 2;
    const product = codePoint * factor;
    const hash = Math.floor(product / 36) + (product % 36);
    sum += hash;
  }
  const checkCodePoint = (36 - (sum % 36)) % 36;
  return GSTIN_BASE36_CHARS[checkCodePoint];
}

export interface GstinValidationResult {
  formatValid: boolean;
  checksumValid: boolean;
  expectedCheckChar: string;
  actualCheckChar: string;
  stateCode: string;
  stateName?: string;
  embeddedPan?: string;
  panEntityType?: string;
}

export function validateGstinFull(rawGstin: string): GstinValidationResult {
  const gstin = rawGstin.trim().toUpperCase();
  const formatValid = GSTIN_FORMAT_REGEX.test(gstin);
  const stateCode = gstin.slice(0, 2);
  const stateName = GST_STATE_CODES[stateCode];

  if (!formatValid) {
    return {
      formatValid: false,
      checksumValid: false,
      expectedCheckChar: "",
      actualCheckChar: gstin[14] ?? "",
      stateCode,
      stateName,
    };
  }

  const expectedCheckChar = computeGstinCheckDigit(gstin.slice(0, 14));
  const actualCheckChar = gstin[14];
  const checksumValid =
    expectedCheckChar !== "" &&
    expectedCheckChar === actualCheckChar &&
    Boolean(stateName);
  const embeddedPan = gstin.slice(2, 12);
  const panEntityType = PAN_ENTITY_MAP[embeddedPan[3]] ?? "Other Entity";

  return {
    formatValid: true,
    checksumValid,
    expectedCheckChar,
    actualCheckChar,
    stateCode,
    stateName,
    embeddedPan,
    panEntityType,
  };
}

export interface PanDecodeResult {
  valid: boolean;
  pan: string;
  entityCode: string;
  entityType: string;
}

export function decodePanEntity(rawPan: string): PanDecodeResult {
  const pan = rawPan.trim().toUpperCase();
  const valid = PAN_FORMAT_REGEX.test(pan);
  const entityCode = pan[3] ?? "";
  const entityType = PAN_ENTITY_MAP[entityCode] ?? "Unknown Entity";
  return { valid, pan, entityCode, entityType };
}

export function decodeIfsc(rawIfsc: string): { valid: boolean; ifsc: string; bankName?: string } {
  const ifsc = rawIfsc.trim().toUpperCase();
  const valid = IFSC_FORMAT_REGEX.test(ifsc);
  return {
    valid,
    ifsc,
    bankName: valid ? BANK_IFSC_PREFIXES[ifsc.slice(0, 4)] : undefined,
  };
}

// Official Verhoeff Dihedral Group D5 Checksum Tables (used by UIDAI Aadhaar)
const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/**
 * Computes Verhoeff check digit for an 11-digit base or validates a 12-digit Aadhaar number.
 */
export function validateVerhoeff(numStr: string): boolean {
  const digits = numStr.replace(/\D/g, "");
  if (digits.length < 12) return false;
  if (/^(\d)\1+$/.test(digits) || digits.startsWith("0") || digits.startsWith("1")) {
    return false; // UIDAI numbers never start with 0 or 1 or consist of all identical digits
  }
  let c = 0;
  const reversed = digits.split("").reverse().map(Number);
  for (let i = 0; i < reversed.length; i++) {
    c = VERHOEFF_D[c][VERHOEFF_P[i % 8][reversed[i]]];
  }
  return c === 0;
}

export function generateVerhoeffAadhaar(elevenDigits: string): string {
  const inv = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];
  const clean = elevenDigits.replace(/\D/g, "").slice(0, 11);
  let c = 0;
  const reversed = clean.split("").reverse().map(Number);
  for (let i = 0; i < reversed.length; i++) {
    c = VERHOEFF_D[c][VERHOEFF_P[(i + 1) % 8][reversed[i]]];
  }
  return clean + String(inv[c]);
}

export function inspectUnmaskedAadhaarChecksums(rawText: string): {
  checked: boolean;
  passed: boolean;
} {
  const matches = Array.from(rawText.matchAll(/\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b/g));
  const candidateDigits: string[] = [];
  for (const m of matches) {
    const idx = m.index ?? 0;
    const windowText = rawText
      .slice(Math.max(0, idx - 45), idx + m[0].length + 25)
      .toLowerCase();
    if (/(aadhaar|aadhar|uidai|vid|kyc|enrol|id\s*no|card)/.test(windowText) || /[\s-]/.test(m[0])) {
      candidateDigits.push(`${m[1]}${m[2]}${m[3]}`);
    }
  }
  if (candidateDigits.length === 0) {
    return { checked: false, passed: false };
  }
  return {
    checked: true,
    passed: candidateDigits.some((d) => validateVerhoeff(d)),
  };
}
