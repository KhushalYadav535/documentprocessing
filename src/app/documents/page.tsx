"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, UploadCloud } from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { DocumentRecord } from "@/lib/types";
import { downloadCsv, formatShortDate } from "@/lib/utils";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { FilterBar } from "@/components/molecules/FilterBar";
import { Pagination } from "@/components/molecules/Pagination";
import { DocumentsTable } from "@/components/organisms/DocumentsTable";
import { BulkActionBar } from "@/components/organisms/BulkActionBar";
import { Button } from "@/components/atoms/Button";

const PAGE_SIZE = 7;

function exportDocumentsToCsv(docs: DocumentRecord[]) {
  const rows = docs.map((d) => ({
    ID: d.id,
    FileName: d.fileName,
    Type: d.type,
    Entity: d.summaryEntity,
    Amount: d.summaryAmount ?? "",
    ConfidencePercent: d.confidence,
    Status: d.status,
    UploadedAt: formatShortDate(d.uploadedAt),
  }));
  downloadCsv(`sentient-documents-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}

function DocumentsContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") ?? "ALL";

  const {
    documents,
    settings,
    updateStatus,
    deleteDocument,
    bulkApprove,
    pushToast,
  } = useDemoStore();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFilter, setDateFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("date_desc");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [nowTimestamp] = useState(() => Date.now());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = documents.filter((doc) => {
      if (typeFilter !== "ALL" && doc.type !== typeFilter) return false;
      if (statusFilter !== "ALL" && doc.status !== statusFilter) return false;

      if (dateFilter !== "ALL") {
        const days = dateFilter === "3D" ? 3 : dateFilter === "7D" ? 7 : 30;
        const diffDays = (nowTimestamp - new Date(doc.uploadedAt).getTime()) / 86400000;
        if (diffDays > days) return false;
      }

      if (q) {
        const inMeta =
          doc.fileName.toLowerCase().includes(q) ||
          doc.type.toLowerCase().includes(q) ||
          doc.summaryEntity.toLowerCase().includes(q) ||
          (doc.summaryAmount ?? "").toLowerCase().includes(q);
        const inFields = doc.fields.some(
          (f) => f.value.toLowerCase().includes(q) || f.label.toLowerCase().includes(q)
        );
        if (!inMeta && !inFields) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "date_asc") {
        return new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
      }
      if (sortBy === "conf_desc") return b.confidence - a.confidence;
      if (sortBy === "conf_asc") return a.confidence - b.confidence;
      return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
    });
  }, [documents, search, typeFilter, statusFilter, dateFilter, sortBy, nowTimestamp]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = (checked: boolean) => {
    const visibleIds = visibleRows.map((r) => r.id);
    if (checked) {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    } else {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    }
  };

  const handleExportVisible = () => {
    if (filtered.length === 0) {
      pushToast({
        title: "Nothing to export",
        description: "Adjust filters so at least one document is visible.",
        variant: "warning",
      });
      return;
    }
    exportDocumentsToCsv(filtered);
    pushToast({
      title: `Exported ${filtered.length} row${filtered.length === 1 ? "" : "s"} to CSV`,
      description: "Downloaded structured document register snapshot.",
      variant: "success",
    });
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Document Register"
        title="Processed"
        italicWord="Archive"
        subtitle="Filter, audit, approve in bulk, or export structured register slices to CSV."
        actionSlot={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={handleExportVisible}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Export CSV
            </Button>
            <Link href="/upload">
              <Button variant="primary" size="md" leftIcon={<UploadCloud className="h-4 w-4" />}>
                Upload Document
              </Button>
            </Link>
          </>
        }
      />

      <div className="space-y-4">
        <FilterBar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          typeFilter={typeFilter}
          onTypeFilterChange={(val) => {
            setTypeFilter(val);
            setPage(1);
          }}
          statusFilter={statusFilter}
          onStatusFilterChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          dateFilter={dateFilter}
          onDateFilterChange={(val) => {
            setDateFilter(val);
            setPage(1);
          }}
          sortBy={sortBy}
          onSortByChange={(val) => {
            setSortBy(val);
            setPage(1);
          }}
        />

        <DocumentsTable
          documents={visibleRows}
          threshold={settings.confidenceThreshold}
          selectable
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onApprove={(id) => updateStatus(id, "Approved")}
          onReject={(id) => updateStatus(id, "Rejected")}
          onDelete={(id) => {
            deleteDocument(id);
            setSelectedIds((prev) => prev.filter((x) => x !== id));
          }}
        />

        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      <BulkActionBar
        selectedCount={selectedIds.length}
        onBulkApprove={() => {
          bulkApprove(selectedIds);
          setSelectedIds([]);
        }}
        onBulkExport={() => {
          const picked = documents.filter((d) => selectedIds.includes(d.id));
          exportDocumentsToCsv(picked);
          pushToast({
            title: `Exported ${picked.length} selected row${picked.length === 1 ? "" : "s"}`,
            variant: "success",
          });
        }}
        onClear={() => setSelectedIds([])}
      />
    </AppShell>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={null}>
      <DocumentsContent />
    </Suspense>
  );
}
