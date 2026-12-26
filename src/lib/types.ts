export type DocumentType =
  | "Tax Invoice"
  | "Purchase Order"
  | "KYC / ID"
  | "Bank Statement"
  | "Utility Bill"
  | "Delivery Challan"
  | "Form / Application";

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
  | "Simulated Sample";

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
  summaryEntity: string; // vendor / holder / applicant name
  summaryAmount?: string; // e.g. "₹1,24,500"
  previewImageUrl?: string; // Compressed JPEG data URL rendered from real uploaded PDF/image
  extractionSource?: ExtractionSource;
  pageCount?: number;
}

export interface DemoSettings {
  confidenceThreshold: number; // default 85
  autoApproveAboveThreshold: boolean; // default false
  companyName: string; // default "Sentient Digital"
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
