"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { SEARCH_PRESETS, searchDocuments } from "@/lib/search";
import { DocumentStatus } from "@/lib/types";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { SearchBar } from "@/components/molecules/SearchBar";
import { DocTypeBadge } from "@/components/molecules/DocTypeBadge";
import { EmptyState } from "@/components/molecules/EmptyState";
import { Chip } from "@/components/atoms/Chip";
import { Badge, statusToBadgeTone } from "@/components/atoms/Badge";
import { ConfidenceBar } from "@/components/atoms/ConfidenceBar";
import { formatShortDate } from "@/lib/utils";

export default function SearchPage() {
  const { documents, settings } = useDemoStore();
  const [query, setQuery] = useState("invoices above ₹1 lakh");
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(
    () => searchDocuments(documents, query),
    [documents, query]
  );

  return (
    <AppShell>
      <PageHeader
        eyebrow="Intelligent Document Search"
        title="Query across"
        italicWord="fields & OCR"
        subtitle="Try natural-language rupee thresholds, GSTIN prefixes, document statuses, or vendor keywords."
      />

      <div className="space-y-6">
        <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 sm:p-6 shadow-[var(--sd-shadow-card)] space-y-4">
          <SearchBar
            value={query}
            onChange={setQuery}
            inputRef={inputRef}
            autoFocus
            placeholder='Try "invoices above ₹1 lakh", "GSTIN 23AAKCS", or "KYC needs review"...'
          />

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted inline-flex items-center gap-1 mr-1">
              <Sparkles className="h-3.5 w-3.5 text-accent" /> Presets:
            </span>
            {SEARCH_PRESETS.map((preset) => (
              <Chip
                key={preset}
                label={preset}
                active={query.trim().toLowerCase() === preset.toLowerCase()}
                onClick={() => setQuery(preset)}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            Showing <strong className="text-ink font-semibold">{matches.length}</strong>{" "}
            matching document{matches.length === 1 ? "" : "s"}
            {query.trim() ? ` for "${query.trim()}"` : ""}
          </span>
        </div>

        {matches.length === 0 ? (
          <EmptyState
            title="No documents matched your query"
            description="Try clicking one of the preset queries above or clear the search box to browse all records."
            ctaLabel="Clear Query"
            onCtaClick={() => setQuery("")}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matches.map(({ document: doc, matchedFieldIds, snippet }) => (
              <Link
                key={doc.id}
                href={`/documents/${doc.id}`}
                className="group rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 shadow-[var(--sd-shadow-card)] hover:shadow-[var(--sd-shadow-card-hover)] hover:border-accent-tint-border transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate group-hover:text-accent transition-colors">
                        {doc.fileName}
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        {doc.summaryEntity} · {formatShortDate(doc.uploadedAt)}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-accent shrink-0" />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <DocTypeBadge type={doc.type} />
                    <Badge tone={statusToBadgeTone(doc.status as DocumentStatus)}>
                      {doc.status}
                    </Badge>
                  </div>

                  {/* Highlighted Match Snippet */}
                  <div className="rounded-[12px] bg-accent-tint/55 border border-accent-tint-border px-3.5 py-2.5">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-accent-hover font-semibold">
                      Matched Extract
                    </p>
                    <p className="mt-0.5 text-xs font-mono text-ink break-words">
                      {snippet}
                    </p>
                  </div>

                  {/* Matched Field Pills */}
                  {matchedFieldIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {doc.fields
                        .filter((f) => matchedFieldIds.includes(f.id))
                        .map((f) => (
                          <span
                            key={f.id}
                            className="rounded-[8px] bg-surface-subtle border border-border px-2 py-1 text-[11px] text-ink-secondary font-mono"
                          >
                            {f.label}: <strong className="text-ink">{f.value}</strong>
                          </span>
                        ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-border flex items-center justify-between gap-3">
                  <span className="text-xs text-muted">Confidence</span>
                  <ConfidenceBar
                    confidence={doc.confidence}
                    threshold={settings.confidenceThreshold}
                    className="w-36"
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
