"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, Search } from "lucide-react";
import { ConfidenceBar } from "@/components/atoms/ConfidenceBar";
import { Badge } from "@/components/atoms/Badge";
import { ValidationRow } from "@/components/molecules/ValidationRow";
import { AuditItem } from "@/components/molecules/AuditItem";
import { TiltSpotlightCard } from "./TiltSpotlightCard";

export function FeatureSplits() {
  return (
    <section className="py-24 sm:py-32 max-w-[1280px] mx-auto px-4 sm:px-8 space-y-24 sm:space-y-32">
      <div className="max-w-2xl pb-6 border-b border-border">
        <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-muted">
          03 — Built for Operations
        </p>
        <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Every workflow tuned for{" "}
          <span className="font-serif italic font-normal text-accent">
            zero blind spots
          </span>
        </h2>
      </div>

      {/* (a) Intelligent Extraction with Confidence Scores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-5 space-y-4"
        >
          <span className="font-mono text-xs text-muted-light">03.A / CONFIDENCE ENGINE</span>
          <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Confidence scores on every single field
          </h3>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Never blindly trust an OCR dump. Sentient scores each extracted attribute individually and flags low-contrast fields below your configured threshold.
          </p>
          <ul className="space-y-2.5 pt-2">
            {[
              "Per-field confidence bars with configurable review thresholds",
              "Inline one-click editing with live bounding-box highlight",
              "Automatic UIDAI masking on sensitive Aadhaar-style IDs",
            ].map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                <span className="mt-0.5 h-5 w-5 rounded-full bg-accent-tint text-accent flex items-center justify-center shrink-0">
                  <Check className="h-3 w-3" />
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="lg:col-span-7">
          <TiltSpotlightCard>
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <span className="text-xs font-semibold text-ink">Extracted Attributes · Tax Invoice</span>
                <Badge tone="success">97% Avg</Badge>
              </div>
              {[
                { label: "Supplier GSTIN", val: "23AAKCS4821F1ZJ", conf: 98 },
                { label: "Invoice Number", val: "INV-2026-0418", conf: 97 },
                { label: "Grand Total (INR)", val: "₹1,24,500", conf: 99 },
                { label: "Residential Address (KYC Sample)", val: "Kothrud, Pune 411038", conf: 78 },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[12px] border border-border bg-surface-subtle/65 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-[11px] text-muted">{row.label}</p>
                    <p className="text-sm font-mono font-medium text-ink">{row.val}</p>
                  </div>
                  <ConfidenceBar confidence={row.conf} threshold={85} className="w-full sm:w-36" />
                </div>
              ))}
            </div>
          </TiltSpotlightCard>
        </div>
      </div>

      {/* (b) Validation & Duplicate Checks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 order-2 lg:order-1">
          <TiltSpotlightCard>
            <div className="space-y-3">
              <ValidationRow
                check={{
                  id: "demo-v1",
                  label: "GSTIN checksum & state code",
                  passed: true,
                  note: "23AAKCS4821F1ZJ matches 15-character GSTIN specification (MP 23).",
                }}
              />
              <ValidationRow
                check={{
                  id: "demo-v2",
                  label: "Taxable + CGST/SGST = Grand Total",
                  passed: true,
                  note: "₹1,05,508 + ₹18,992 reconciles exactly to ₹1,24,500.",
                }}
              />
              <ValidationRow
                check={{
                  id: "demo-v3",
                  label: "Duplicate invoice guard",
                  passed: true,
                  note: "No prior entry found for INV-2026-0418 across active register.",
                }}
              />
            </div>
          </TiltSpotlightCard>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-5 order-1 lg:order-2 space-y-4"
        >
          <span className="font-mono text-xs text-muted-light">03.B / COMPLIANCE GUARDRAILS</span>
          <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Deterministic GSTIN, PAN &amp; duplicate checks
          </h3>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Catch forged GST numbers, rounding mismatches, future dates, and duplicate vendor bills before a single rupee leaves accounts payable.
          </p>
          <ul className="space-y-2.5 pt-2">
            {[
              "Regex + state-code validation for Indian GSTIN & PAN",
              "Automated line-item sum vs subtotal & tax reconciliation",
              "Instant duplicate document number detection across register",
            ].map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                <span className="mt-0.5 h-5 w-5 rounded-full bg-accent-tint text-accent flex items-center justify-center shrink-0">
                  <Check className="h-3 w-3" />
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>

      {/* (c) Intelligent Document Search */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-5 space-y-4"
        >
          <span className="font-mono text-xs text-muted-light">03.C / INTELLIGENT SEARCH</span>
          <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Query your archive in plain business language
          </h3>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Stop digging through nested folders. Search by Indian rupee thresholds, GSTIN prefixes, document status, or vendor names with instant field highlighting.
          </p>
          <ul className="space-y-2.5 pt-2">
            {[
              'Understands Indian units like "invoices above ₹1 lakh"',
              "Matches both structured JSON fields and raw OCR text",
              "Highlights exact matched attributes inside search results",
            ].map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                <span className="mt-0.5 h-5 w-5 rounded-full bg-accent-tint text-accent flex items-center justify-center shrink-0">
                  <Check className="h-3 w-3" />
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="lg:col-span-7">
          <TiltSpotlightCard>
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 rounded-[12px] border border-accent-tint-border bg-accent-tint/35 px-3.5 py-2.5">
                <Search className="h-4 w-4 text-accent shrink-0" />
                <span className="text-sm font-mono text-ink">invoices above ₹1 lakh</span>
                <Badge tone="accent" dot={false} className="ml-auto text-[10px]">
                  2 Matches
                </Badge>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    file: "Sharma_Traders_INV-2026-0418.pdf",
                    match: "Grand Total: ₹1,24,500 · GSTIN: 23AAKCS4821F1ZJ",
                    status: "Processed" as const,
                  },
                  {
                    file: "Nair_Healthcare_INV-8892.pdf",
                    match: "Grand Total: ₹1,68,200 · GSTIN: 32AAACN7731D1ZW",
                    status: "Approved" as const,
                  },
                ].map((r) => (
                  <div
                    key={r.file}
                    className="rounded-[12px] border border-border bg-surface-subtle/60 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{r.file}</p>
                      <p className="text-xs font-mono text-accent-hover truncate">{r.match}</p>
                    </div>
                    <Badge tone={r.status === "Approved" ? "success" : "accent"}>
                      {r.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </TiltSpotlightCard>
        </div>
      </div>

      {/* (d) Audit Trail & Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 order-2 lg:order-1">
          <TiltSpotlightCard>
            <div className="pt-1">
              <AuditItem
                entry={{
                  id: "m1",
                  action: "Uploaded",
                  timestamp: "2026-12-26T09:15:00.000Z",
                  actor: "Meera Joshi (AP Desk)",
                  detail: "Ingested Sharma_Traders_INV-2026-0418.pdf (412 KB)",
                }}
                isLast={false}
              />
              <AuditItem
                entry={{
                  id: "m2",
                  action: "Processed",
                  timestamp: "2026-12-26T09:15:03.000Z",
                  actor: "Sentient OCR Engine v3.4",
                  detail: "Extracted 7 fields with 96% avg confidence in 3.1s",
                }}
                isLast={false}
              />
              <AuditItem
                entry={{
                  id: "m3",
                  action: "Approved",
                  timestamp: "2026-12-26T09:18:22.000Z",
                  actor: "Ananya Deshmukh (Finance Lead)",
                  detail: "Approved & queued for ERP ledger sync",
                }}
                isLast={true}
              />
            </div>
          </TiltSpotlightCard>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-5 order-1 lg:order-2 space-y-4"
        >
          <span className="font-mono text-xs text-muted-light">03.D / GOVERNANCE &amp; EXPORT</span>
          <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Immutable audit trail &amp; bulk approvals
          </h3>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Every upload, OCR run, manual field edit, and approval sign-off writes an immutable timestamped record — ready for statutory audits.
          </p>
          <ul className="space-y-2.5 pt-2">
            {[
              "Chronological history from ingestion to ERP export",
              "Bulk approve & one-click CSV export from the register",
              "Pretty-printed JSON & raw OCR text copyable in one click",
            ].map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                <span className="mt-0.5 h-5 w-5 rounded-full bg-accent-tint text-accent flex items-center justify-center shrink-0">
                  <Check className="h-3 w-3" />
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
