import { CustomSchemaDef, OcrLanguageCode } from "./types";

export const OCR_LANGUAGE_OPTIONS: { value: OcrLanguageCode; label: string }[] = [
  { value: "eng", label: "English (Default)" },
  { value: "eng+hin", label: "Hindi + English (हिन्दी)" },
  { value: "eng+mar", label: "Marathi + English (मराठी)" },
  { value: "eng+tam", label: "Tamil + English (தமிழ்)" },
  { value: "eng+guj", label: "Gujarati + English (ગુજરાતી)" },
  { value: "eng+ben", label: "Bengali + English (বাংলা)" },
];

export function slugifySchemaKey(label: string): string {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "custom_field"
  );
}

export function createStarterCustomSchemas(): CustomSchemaDef[] {
  const now = "2026-12-26T10:00:00.000Z";
  return [
    {
      id: "schema-lease-agreement",
      name: "Commercial Lease / Rent Agreement",
      description: "Extracts landlord, tenant, monthly rent, security deposit, lock-in period & execution date.",
      createdAt: now,
      fields: [
        { id: "lf-1", key: "landlord_name", label: "Landlord / Lessor", type: "text", hints: "lessor, landlord, owner, first party" },
        { id: "lf-2", key: "tenant_name", label: "Tenant / Lessee", type: "text", hints: "lessee, tenant, second party, licensee" },
        { id: "lf-3", key: "monthly_rent", label: "Monthly Rent", type: "currency", hints: "monthly rent, license fee, rent per month" },
        { id: "lf-4", key: "security_deposit", label: "Security Deposit", type: "currency", hints: "security deposit, refundable deposit, deposit" },
        { id: "lf-5", key: "effective_date", label: "Commencement Date", type: "date", hints: "commencement date, effective date, start date, dated" },
      ],
    },
    {
      id: "schema-insurance-policy",
      name: "Insurance Policy Certificate",
      description: "Extracts policy number, insurer, policyholder, sum insured, premium & expiry date.",
      createdAt: now,
      fields: [
        { id: "ip-1", key: "policy_number", label: "Policy Number", type: "identifier", hints: "policy no, policy number, certificate no" },
        { id: "ip-2", key: "insured_name", label: "Insured / Proposer", type: "text", hints: "insured, proposer, policyholder, name" },
        { id: "ip-3", key: "sum_insured", label: "Sum Insured / Coverage", type: "currency", hints: "sum insured, idv, coverage, limit" },
        { id: "ip-4", key: "premium_paid", label: "Total Premium", type: "currency", hints: "total premium, net premium, gross premium" },
        { id: "ip-5", key: "expiry_date", label: "Expiry / Valid Till", type: "date", hints: "expiry, valid till, valid upto, period end" },
      ],
    },
  ];
}
