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
  num: string;
  title: string;
  preset: SamplePresetKey;
  fieldsCount: string;
  desc: string;
  icon: React.ReactNode;
  sampleTag: string;
}

const SOLUTIONS: SolutionItem[] = [
  {
    num: "01",
    title: "Tax Invoices",
    preset: "invoice",
    fieldsCount: "07+ FIELDS · GSTIN + HSN",
    desc: "Extracts supplier GSTIN, invoice numbers, CGST/SGST splits, and verifies taxable totals.",
    icon: <Receipt className="h-4.5 w-4.5" />,
    sampleTag: "Run Invoice Demo",
  },
  {
    num: "02",
    title: "KYC Documents",
    preset: "kyc",
    fieldsCount: "05 FIELDS · UIDAI MASKED",
    desc: "Reads Aadhaar-style cards and PAN records while automatically masking first 8 ID digits.",
    icon: <ShieldCheck className="h-4.5 w-4.5" />,
    sampleTag: "Run KYC Demo",
  },
  {
    num: "03",
    title: "Purchase Orders",
    preset: "po",
    fieldsCount: "06 FIELDS · 3-WAY MATCH",
    desc: "Captures PO numbers, vendor GSTIN, payment terms, and delivery schedules.",
    icon: <FileSpreadsheet className="h-4.5 w-4.5" />,
    sampleTag: "Run PO Demo",
  },
  {
    num: "04",
    title: "Bank Statements",
    preset: "bank_statement",
    fieldsCount: "05 SUMMARY + LEDGER",
    desc: "Parses corporate banking PDFs, reconciles opening/closing balances, and tags entries.",
    icon: <Landmark className="h-4.5 w-4.5" />,
    sampleTag: "Run Statement Demo",
  },
  {
    num: "05",
    title: "Forms & Applications",
    preset: "form",
    fieldsCount: "05 FIELDS · UDYAM + PAN",
    desc: "Digitizes MSME loan forms, Udyam registrations, and enterprise onboarding packets.",
    icon: <FileText className="h-4.5 w-4.5" />,
    sampleTag: "Run Form Demo",
  },
  {
    num: "06",
    title: "Delivery Challans",
    preset: "challan",
    fieldsCount: "05 FIELDS · RTO PLATE",
    desc: "Captures challan numbers, RTO vehicle registration plates, consignors, and goods value.",
    icon: <Truck className="h-4.5 w-4.5" />,
    sampleTag: "Run Challan Demo",
  },
];

export function SolutionsGrid() {
  const router = useRouter();

  return (
    <section
      id="solutions"
      className="py-24 sm:py-32 bg-surface border-y border-border"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 pb-6 border-b border-border">
          <div className="max-w-2xl">
            <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-muted mb-3">
              02 — Supported Schemas
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              Select a document type to{" "}
              <span className="font-serif italic font-normal text-accent">
                test live
              </span>
            </h2>
          </div>
          <p className="text-sm text-muted max-w-sm">
            Every card opens the Upload scanner preconfigured with an authentic Indian template.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SOLUTIONS.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.04 }}
            >
              <TiltSpotlightCard
                onClick={() => router.push(`/upload?sample=${item.preset}`)}
                className="h-full"
              >
                <div className="flex flex-col h-full justify-between gap-7">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <span className="h-10 w-10 rounded-[10px] bg-surface-subtle border border-border text-ink flex items-center justify-center">
                        {item.icon}
                      </span>
                      <span className="text-[10px] font-mono tracking-wider text-muted">
                        {item.num} · {item.fieldsCount}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-ink tracking-tight">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">{item.desc}</p>
                  </div>

                  <div className="flex items-center justify-between pt-3.5 border-t border-border text-xs font-medium text-ink group-hover:text-accent transition-colors">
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
