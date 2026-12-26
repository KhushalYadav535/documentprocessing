"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  FileSpreadsheet,
  FileText,
  Landmark,
  Receipt,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { SamplePresetKey } from "@/lib/types";
import { TiltSpotlightCard } from "./TiltSpotlightCard";

interface SolutionItem {
  title: string;
  preset: SamplePresetKey;
  fieldsCount: string;
  desc: string;
  icon: React.ReactNode;
  sampleTag: string;
}

const SOLUTIONS: SolutionItem[] = [
  {
    title: "Tax Invoices",
    preset: "invoice",
    fieldsCount: "7+ fields + HSN lines",
    desc: "Extracts supplier GSTIN, invoice numbers, CGST/SGST splits, and verifies taxable totals.",
    icon: <Receipt className="h-5 w-5" />,
    sampleTag: "Run Invoice Demo",
  },
  {
    title: "KYC Documents",
    preset: "kyc",
    fieldsCount: "5 identity fields",
    desc: "Reads Aadhaar-style cards and PAN records while automatically masking first 8 ID digits.",
    icon: <ShieldCheck className="h-5 w-5" />,
    sampleTag: "Run KYC Demo",
  },
  {
    title: "Purchase Orders",
    preset: "po",
    fieldsCount: "6 PO header & line fields",
    desc: "Captures PO numbers, vendor GSTIN, payment terms, and delivery schedules for 3-way match.",
    icon: <FileSpreadsheet className="h-5 w-5" />,
    sampleTag: "Run PO Demo",
  },
  {
    title: "Bank Statements",
    preset: "bank_statement",
    fieldsCount: "5 summaries + ledger rows",
    desc: "Parses corporate banking PDFs, reconciles opening/closing balances, and tags credits/debits.",
    icon: <Landmark className="h-5 w-5" />,
    sampleTag: "Run Statement Demo",
  },
  {
    title: "Forms & Applications",
    preset: "form",
    fieldsCount: "5 application keys",
    desc: "Digitizes MSME loan forms, Udyam registrations, and enterprise onboarding applications.",
    icon: <FileText className="h-5 w-5" />,
    sampleTag: "Run Form Demo",
  },
  {
    title: "Delivery Challans",
    preset: "challan",
    fieldsCount: "5 dispatch fields",
    desc: "Captures challan numbers, RTO vehicle registration plates, consignor details, and goods value.",
    icon: <Truck className="h-5 w-5" />,
    sampleTag: "Run Challan Demo",
  },
];

export function SolutionsGrid() {
  const router = useRouter();

  return (
    <section
      id="solutions"
      className="py-24 sm:py-28 bg-surface/65 border-y border-border"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-accent">
              02 — Supported Document Types
            </p>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              Click any document type to{" "}
              <span className="font-serif italic font-normal text-accent">
                test it live
              </span>
            </h2>
          </div>
          <p className="text-sm text-muted max-w-sm">
            Selecting any card launches our live Upload simulator preloaded with that sample template.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SOLUTIONS.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
            >
              <TiltSpotlightCard
                borderBeam
                onClick={() => router.push(`/upload?sample=${item.preset}`)}
                className="h-full"
              >
                <div className="flex flex-col h-full justify-between gap-6">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <span className="h-11 w-11 rounded-[14px] bg-accent-tint border border-accent-tint-border text-accent flex items-center justify-center">
                        {item.icon}
                      </span>
                      <span className="rounded-full bg-surface-subtle border border-border px-2.5 py-1 text-[11px] font-mono text-muted">
                        {item.fieldsCount}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-ink">{item.title}</h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">{item.desc}</p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border text-xs font-semibold text-accent">
                    <span>{item.sampleTag}</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>
              </TiltSpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
