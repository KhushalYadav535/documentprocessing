export type DocumentType =
  | "Tax Invoice"
  | "Purchase Order"
  | "KYC / ID"
  | "Bank Statement"
  | "Utility Bill"
  | "Delivery Challan"
  | "Form / Application"
  | "Contract / Legal"
  | "Resume / CV"
  | "Medical Report"
  | "Custom Schema";

export type DocumentStatus =
  | "Processed"
  | "Needs Review"
  | "Approved"
  | "Rejected";

export interface BoundingBoxHint {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  w: number; // percentage 0-100
  h: number; // percentage 0-100
}

export interface ExtractedField {
  id: string;
  key: string;
  label: string;
  value: string;
  confidence: number; // 0 - 100
  edited?: boolean;
  box?: BoundingBoxHint;
}

export interface ValidationCheck {
  id: string;
  label: string;
  passed: boolean;
  note: string;
}

export interface AuditEntry {
  id: string;
  action: "Uploaded" | "Processed" | "Edited" | "Approved" | "Rejected" | "Re-upload Requested";
  timestamp: string; // ISO string
  actor: string;
  detail: string;
}

export interface LineItem {
  description: string;
  hsnOrCode?: string;
  qty: number;
  rate: number;
  amount: number;
}

export interface BankTransaction {
  date: string;
  narration: string;
  debit?: number;
  credit?: number;
  balance: number;
}

export type ExtractionSource =
  | "Real PDF Scan"
  | "Real OCR Scan"
  | "Real Text Parse"
  | "Real DOCX Parse"
  | "Real XLSX Parse"
  | "Real Email Parse"
  | "Simulated Sample";

export type OcrLanguageCode =
  | "eng"
  | "eng+hin"
  | "eng+mar"
  | "eng+tam"
  | "eng+guj"
  | "eng+ben";

export type CustomSchemaFieldType =
  | "text"
  | "currency"
  | "date"
  | "identifier"
  | "contact";

export interface CustomSchemaFieldDef {
  id: string;
  key: string;
  label: string;
  type: CustomSchemaFieldType;
  hints: string;
}

export interface CustomSchemaDef {
  id: string;
  name: string;
  description: string;
  fields: CustomSchemaFieldDef[];
  createdAt: string;
}

export interface DecodedCodePayload {
  format: string; // e.g. "QR Code", "Code 128", "GST e-Invoice QR", "UPI QR"
  rawValue: string; // Redacted if Aadhaar XML
  kind: "gst_einvoice" | "upi" | "json" | "aadhaar_qr" | "url" | "text";
  parsedFields?: Record<string, string>;
}

export interface DocumentForensics {
  sha256?: string;
  duplicateOfFileName?: string;
  producer?: string;
  creator?: string;
  creationDate?: string;
  modDate?: string;
  revisionCount?: number;
  tamperingRisk: "Low" | "Medium" | "High";
  tamperFlags: string[];
  sharpnessScore?: number; // 0 - 100
  brightnessScore?: number; // 0 - 100
  aadhaarVerhoeffChecked?: boolean;
  aadhaarVerhoeffPassed?: boolean;
}

export interface DocumentRecord {
  id: string;
  type: DocumentType;
  fileName: string;
  fileSizeLabel: string;
  uploadedAt: string; // ISO string
  processingSeconds: number;
  manualMinutesEstimate: number;
  status: DocumentStatus;
  confidence: number; // 0 - 100 average
  fields: ExtractedField[];
  validations: ValidationCheck[];
  rawText: string;
  auditTrail: AuditEntry[];
  lineItems?: LineItem[];
  transactions?: BankTransaction[];
  summaryEntity: string;
  summaryAmount?: string;
  previewImageUrl?: string;
  extractionSource?: ExtractionSource;
  pageCount?: number;
  customSchemaName?: string;
  ocrLanguage?: OcrLanguageCode;
  forensics?: DocumentForensics;
  decodedCodes?: DecodedCodePayload[];
}

export interface DemoSettings {
  confidenceThreshold: number;
  autoApproveAboveThreshold: boolean;
  companyName: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "info" | "warning" | "danger";
}

export type SamplePresetKey =
  | "invoice"
  | "kyc"
  | "po"
  | "bank_statement"
  | "challan"
  | "form";
