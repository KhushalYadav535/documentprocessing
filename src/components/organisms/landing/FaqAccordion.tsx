"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "How accurate is extraction on smartphone photos or skewed PDF scans?",
    a: "Sentient runs perspective de-warping, contrast normalization, and table-grid reconstruction prior to field extraction. Across Indian GST invoices and KYC IDs, average precision exceeds 98%, while blurry fields automatically route to human review based on your confidence threshold.",
  },
  {
    q: "Does it support Hindi, bilingual invoices, and regional Indian formats?",
    a: "Yes. Production pipelines handle English + Devanagari/regional bilingual headers, handwritten vehicle numbers on delivery challans, Indian number grouping (lakhs/crores), HSN/SAC codes, and state-wise GSTIN checksums.",
  },
  {
    q: "How does it integrate with Tally, SAP, Zoho Books, or internal ERPs?",
    a: "Every approved document produces deterministic JSON payloads and webhook events alongside CSV batch exports. In production, REST webhooks push directly into SAP B1, Zoho Books, TallyPrime connectors, or custom loan origination systems.",
  },
  {
    q: "How are Aadhaar numbers and sensitive KYC documents protected?",
    a: "Following UIDAI and DPDP Act compliance guidelines, the extraction layer masks the first 8 digits (XXXX-XXXX-4821) automatically before persistence. Note: this browser demo runs 100% locally in memory and localStorage without transmitting any files.",
  },
  {
    q: "Can Sentient Digital deploy inside our own AWS Mumbai VPC or on-premise?",
    a: "Yes. Enterprise clients can deploy containerized OCR and validation workers inside their own VPC (AWS ap-south-1, Azure Central India) or air-gapped on-premise clusters with zero external internet egress.",
  },
  {
    q: "How is pricing structured after a pilot?",
    a: "Pricing scales transparently per processed document tier with no per-seat licensing fees for operations reviewers, plus optional SLA and custom ERP connector packages.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="py-24 sm:py-28 bg-surface/75 border-t border-border"
    >
      <div className="max-w-[920px] mx-auto px-4 sm:px-8">
        <div className="text-center mb-12">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-muted">
            05 — Frequently Asked Questions
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Questions enterprise teams ask{" "}
            <span className="font-serif italic font-normal text-accent">
              before pilot
            </span>
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className={cn(
                  "rounded-[18px] border bg-surface transition-colors",
                  isOpen ? "border-accent-tint-border shadow-[var(--sd-shadow-card)]" : "border-border"
                )}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-5 sm:px-6 py-4.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-ink">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4.5 w-4.5 text-muted shrink-0 transition-transform duration-200",
                      isOpen && "rotate-180 text-accent"
                    )}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-5 pt-0 text-sm text-muted leading-relaxed border-t border-border/60 mt-0.5 pt-3.5">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
