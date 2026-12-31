"use client";

import React, { useCallback, useContext, useState, useSyncExternalStore } from "react";
import { defaultExtractor, ExtractionRequest, runValidations } from "@/lib/extraction";
import { createStarterCustomSchemas } from "@/lib/customSchemas";
import { createSeedDocuments, DEFAULT_SETTINGS } from "@/lib/seedData";
import {
  CustomSchemaDef,
  DecodedCodePayload,
  DemoSettings,
  DocumentForensics,
  DocumentRecord,
  DocumentStatus,
  ExtractionSource,
  OcrLanguageCode,
  SamplePresetKey,
  ToastMessage,
} from "@/lib/types";
import type { ScannedLine } from "@/lib/fileScanner";
import { useIsClient } from "@/lib/useMediaHooks";

const STORAGE_KEY = "sd-doc-demo-v1";

interface PersistedState {
  documents: DocumentRecord[];
  settings: DemoSettings;
  customSchemas: CustomSchemaDef[];
  ocrLanguage: OcrLanguageCode;
}

const SERVER_SNAPSHOT: PersistedState = {
  documents: createSeedDocuments(),
  settings: DEFAULT_SETTINGS,
  customSchemas: createStarterCustomSchemas(),
  ocrLanguage: "eng",
};

let memoryState: PersistedState | null = null;
const listeners = new Set<() => void>();

function readInitialClientState(): PersistedState {
  if (memoryState) return memoryState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const docs =
        Array.isArray(parsed.documents) && parsed.documents.length > 0
          ? parsed.documents
          : createSeedDocuments();
      const cfg = parsed.settings
        ? { ...DEFAULT_SETTINGS, ...parsed.settings }
        : DEFAULT_SETTINGS;
      const schemas =
        Array.isArray(parsed.customSchemas) && parsed.customSchemas.length > 0
          ? parsed.customSchemas
          : createStarterCustomSchemas();
      const ocrLang: OcrLanguageCode = parsed.ocrLanguage ?? "eng";
      memoryState = {
        documents: docs,
        settings: cfg,
        customSchemas: schemas,
        ocrLanguage: ocrLang,
      };
      return memoryState;
    }
  } catch {
    // Ignore storage read failure
  }

  const seeded: PersistedState = {
    documents: createSeedDocuments(),
    settings: DEFAULT_SETTINGS,
    customSchemas: createStarterCustomSchemas(),
    ocrLanguage: "eng",
  };
  memoryState = seeded;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // Ignore quota failure
  }
  return seeded;
}

function writeClientState(updater: (prev: PersistedState) => PersistedState) {
  const prev = readInitialClientState();
  const next = updater(prev);
  memoryState = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    try {
      const compactDocs = next.documents.map((doc, idx) =>
        idx === 0 ? doc : { ...doc, previewImageUrl: undefined }
      );
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...next, documents: compactDocs })
      );
    } catch {
      // Ignore if still constrained
    }
  }
  listeners.forEach((l) => l());
}

function subscribeStore(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

interface DemoStoreContextValue {
  documents: DocumentRecord[];
  settings: DemoSettings;
  customSchemas: CustomSchemaDef[];
  ocrLanguage: OcrLanguageCode;
  isHydrated: boolean;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
  processUpload: (params: {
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
    silentToast?: boolean;
  }) => DocumentRecord;
  updateField: (docId: string, fieldId: string, newValue: string) => void;
  updateStatus: (docId: string, status: DocumentStatus, note?: string) => void;
  requestReupload: (docId: string, note?: string) => void;
  deleteDocument: (docId: string) => void;
  bulkApprove: (docIds: string[]) => void;
  updateSettings: (partial: Partial<DemoSettings>) => void;
  setOcrLanguage: (lang: OcrLanguageCode) => void;
  saveCustomSchema: (schema: CustomSchemaDef) => void;
  deleteCustomSchema: (schemaId: string) => void;
  resetDemoData: () => void;
}

const DemoStoreContext = React.createContext<DemoStoreContextValue | null>(null);

function buildUploadToastDescription(doc: DocumentRecord, threshold: number): string {
  if (doc.status !== "Needs Review") {
    return `${doc.fileName} extracted ${doc.fields.length} fields (${doc.confidence}% confidence).`;
  }

  const failedChecks = doc.validations.filter((v) => !v.passed);
  const lowFields = doc.fields.filter((f) => f.confidence < threshold);

  if (failedChecks.length > 0 && lowFields.length === 0 && doc.confidence >= threshold) {
    const extra = failedChecks.length > 1 ? ` (+${failedChecks.length - 1} more)` : "";
    return `${doc.fileName} flagged for review (${doc.confidence}% conf): ${failedChecks[0].label}${extra}.`;
  }

  if (failedChecks.length > 0 && lowFields.length > 0) {
    return `${doc.fileName} flagged for review: ${failedChecks[0].label} & ${lowFields[0].label} (${lowFields[0].confidence}%).`;
  }

  if (lowFields.length > 0) {
    return `${doc.fileName} flagged for review: ${lowFields[0].label} scored ${lowFields[0].confidence}% (below ${threshold}% threshold).`;
  }

  return `${doc.fileName} flagged for review (${doc.confidence}% avg confidence below ${threshold}% threshold).`;
}

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useIsClient();
  const state = useSyncExternalStore(
    subscribeStore,
    readInitialClientState,
    () => SERVER_SNAPSHOT
  );

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const processUpload = useCallback(
    (
      params: Omit<ExtractionRequest, "existingDocuments" | "settings"> & {
        silentToast?: boolean;
      }
    ) => {
      const current = readInitialClientState();
      const doc = defaultExtractor.extract({
        ...params,
        existingDocuments: current.documents,
        settings: current.settings,
      });
      writeClientState((prev) => ({
        ...prev,
        documents: [doc, ...prev.documents],
      }));
      if (!params.silentToast) {
        const srcTag = doc.extractionSource ? ` (${doc.extractionSource})` : "";
        pushToast({
          title: `${doc.type} processed in ${doc.processingSeconds}s${srcTag}`,
          description: buildUploadToastDescription(doc, current.settings.confidenceThreshold),
          variant: doc.status === "Needs Review" ? "warning" : "success",
        });
      }
      return doc;
    },
    [pushToast]
  );

  const updateField = useCallback(
    (docId: string, fieldId: string, newValue: string) => {
      writeClientState((prev) => ({
        ...prev,
        documents: prev.documents.map((doc) => {
          if (doc.id !== docId) return doc;
          const targetField = doc.fields.find((f) => f.id === fieldId);
          if (!targetField || targetField.value === newValue) return doc;

          const updatedFields = doc.fields.map((f) =>
            f.id === fieldId
              ? { ...f, value: newValue, edited: true, confidence: Math.max(f.confidence, 99) }
              : f
          );
          const avgConfidence = Math.round(
            updatedFields.reduce((acc, f) => acc + f.confidence, 0) / updatedFields.length
          );
          const validations = runValidations(
            doc.type,
            updatedFields,
            prev.documents,
            doc.id,
            doc.lineItems,
            doc.forensics,
            doc.decodedCodes
          );

          const summaryAmountField = updatedFields.find((f) =>
            ["total_amount", "requested_amount", "closing_balance", "declared_value"].includes(
              f.key
            )
          );
          const summaryEntityField = updatedFields.find((f) =>
            [
              "vendor_name",
              "full_name",
              "account_holder",
              "consignor",
              "applicant_business",
              "provider",
              "counterparty",
              "candidate_name",
              "patient_name",
            ].includes(f.key)
          );

          return {
            ...doc,
            fields: updatedFields,
            confidence: avgConfidence,
            validations,
            summaryAmount: summaryAmountField?.value ?? doc.summaryAmount,
            summaryEntity: summaryEntityField?.value ?? doc.summaryEntity,
            auditTrail: [
              ...doc.auditTrail,
              {
                id: `a-${Date.now()}`,
                action: "Edited",
                timestamp: new Date().toISOString(),
                actor: "Operations Reviewer",
                detail: `Updated ${targetField.label} from "${targetField.value}" to "${newValue}"`,
              },
            ],
          };
        }),
      }));
      pushToast({
        title: "Field saved",
        description: "Extraction record updated and logged to audit trail.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const updateStatus = useCallback(
    (docId: string, status: DocumentStatus, note?: string) => {
      writeClientState((prev) => ({
        ...prev,
        documents: prev.documents.map((doc) => {
          if (doc.id !== docId) return doc;
          return {
            ...doc,
            status,
            auditTrail: [
              ...doc.auditTrail,
              {
                id: `a-${Date.now()}`,
                action:
                  status === "Approved"
                    ? "Approved"
                    : status === "Rejected"
                    ? "Rejected"
                    : "Edited",
                timestamp: new Date().toISOString(),
                actor: "Operations Reviewer",
                detail: note ?? `Document marked as ${status}`,
              },
            ],
          };
        }),
      }));
      pushToast({
        title: `Document ${status}`,
        description: note ?? `Status changed to ${status} across register and dashboard.`,
        variant: status === "Rejected" ? "danger" : "success",
      });
    },
    [pushToast]
  );

  const requestReupload = useCallback(
    (docId: string, note?: string) => {
      const trimmedNote = note?.trim();
      let previousStatus: DocumentStatus | undefined;
      writeClientState((prev) => ({
        ...prev,
        documents: prev.documents.map((doc) => {
          if (doc.id !== docId) return doc;
          previousStatus = doc.status;
          const transition =
            doc.status !== "Needs Review"
              ? `Status changed from ${doc.status} → Needs Review. `
              : "";
          return {
            ...doc,
            status: "Needs Review",
            auditTrail: [
              ...doc.auditTrail,
              {
                id: `a-${Date.now()}`,
                action: "Re-upload Requested",
                timestamp: new Date().toISOString(),
                actor: "Operations Reviewer",
                detail: `${transition}${
                  trimmedNote || "Requested higher-resolution scan from submitter"
                }`,
              },
            ],
          };
        }),
      }));
      pushToast({
        title: "Re-upload requested",
        description:
          previousStatus === "Rejected"
            ? "Document moved from Rejected back to Needs Review and logged to Audit Trail."
            : trimmedNote || "Notification logged and document placed in Needs Review.",
        variant: "info",
      });
    },
    [pushToast]
  );

  const deleteDocument = useCallback(
    (docId: string) => {
      writeClientState((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== docId),
      }));
      pushToast({
        title: "Document removed",
        description: "Record deleted from the register.",
        variant: "info",
      });
    },
    [pushToast]
  );

  const bulkApprove = useCallback(
    (docIds: string[]) => {
      const idSet = new Set(docIds);
      const now = new Date().toISOString();
      writeClientState((prev) => ({
        ...prev,
        documents: prev.documents.map((doc) =>
          idSet.has(doc.id)
            ? {
                ...doc,
                status: "Approved",
                auditTrail: [
                  ...doc.auditTrail,
                  {
                    id: `a-${Date.now()}-${doc.id}`,
                    action: "Approved",
                    timestamp: now,
                    actor: "Bulk Approval Action",
                    detail: "Approved via register bulk selection",
                  },
                ],
              }
            : doc
        ),
      }));
      pushToast({
        title: `Approved ${docIds.length} document${docIds.length === 1 ? "" : "s"}`,
        description: "All selected records marked Approved.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const updateSettings = useCallback(
    (partial: Partial<DemoSettings>) => {
      writeClientState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
      pushToast({
        title: "Demo settings updated",
        description: "Changes persisted locally and active immediately.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const setOcrLanguage = useCallback((lang: OcrLanguageCode) => {
    writeClientState((prev) => ({
      ...prev,
      ocrLanguage: lang,
    }));
  }, []);

  const saveCustomSchema = useCallback(
    (schema: CustomSchemaDef) => {
      writeClientState((prev) => {
        const exists = prev.customSchemas.some((s) => s.id === schema.id);
        return {
          ...prev,
          customSchemas: exists
            ? prev.customSchemas.map((s) => (s.id === schema.id ? schema : s))
            : [schema, ...prev.customSchemas],
        };
      });
      pushToast({
        title: `Saved schema "${schema.name}"`,
        description: `${schema.fields.length} custom extraction fields ready for any document.`,
        variant: "success",
      });
    },
    [pushToast]
  );

  const deleteCustomSchema = useCallback(
    (schemaId: string) => {
      writeClientState((prev) => ({
        ...prev,
        customSchemas: prev.customSchemas.filter((s) => s.id !== schemaId),
      }));
      pushToast({
        title: "Custom schema deleted",
        variant: "info",
      });
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    writeClientState(() => ({
      documents: createSeedDocuments(),
      settings: DEFAULT_SETTINGS,
      customSchemas: createStarterCustomSchemas(),
      ocrLanguage: "eng",
    }));
    pushToast({
      title: "Demo data reset",
      description: "Restored seeded documents, starter schemas, and default settings.",
      variant: "info",
    });
  }, [pushToast]);

  return (
    <DemoStoreContext.Provider
      value={{
        documents: state.documents,
        settings: state.settings,
        customSchemas: state.customSchemas,
        ocrLanguage: state.ocrLanguage,
        isHydrated,
        toasts,
        pushToast,
        dismissToast,
        processUpload,
        updateField,
        updateStatus,
        requestReupload,
        deleteDocument,
        bulkApprove,
        updateSettings,
        setOcrLanguage,
        saveCustomSchema,
        deleteCustomSchema,
        resetDemoData,
      }}
    >
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return ctx;
}
