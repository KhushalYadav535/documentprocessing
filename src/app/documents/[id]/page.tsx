"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { useDemoStore } from "@/context/DemoStoreContext";
import { AppShell } from "@/components/templates/AppShell";
import { DetailLayout } from "@/components/templates/DetailLayout";
import { EmptyState } from "@/components/molecules/EmptyState";

export default function DocumentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    documents,
    settings,
    updateField,
    updateStatus,
    requestReupload,
    pushToast,
  } = useDemoStore();

  const doc = documents.find((d) => d.id === params.id);

  return (
    <AppShell>
      {!doc ? (
        <div className="py-12">
          <EmptyState
            title="Document not found"
            description="This document may have been deleted from your browser register or the URL is invalid."
            ctaLabel="Back to Register"
            onCtaClick={() => router.push("/documents")}
          />
        </div>
      ) : (
        <DetailLayout
          document={doc}
          threshold={settings.confidenceThreshold}
          onSaveField={(fieldId, nextValue) =>
            updateField(doc.id, fieldId, nextValue)
          }
          onApprove={() => updateStatus(doc.id, "Approved")}
          onReject={(reason) => updateStatus(doc.id, "Rejected", reason)}
          onRequestReupload={(reason) => requestReupload(doc.id, reason)}
          onCopySuccess={() =>
            pushToast({
              title: "Copied to clipboard",
              description: "Payload ready to paste into your API client or ERP.",
              variant: "info",
            })
          }
        />
      )}
    </AppShell>
  );
}
