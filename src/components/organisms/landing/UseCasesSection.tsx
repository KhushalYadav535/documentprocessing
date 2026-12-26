"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Landmark, UserCheck } from "lucide-react";
import { TiltSpotlightCard } from "./TiltSpotlightCard";

const USE_CASES = [
  {
    num: "01",
    title: "Accounts Payable",
    metric: "4.5x faster invoice-to-ERP posting",
    desc: "Match vendor GST invoices against purchase orders automatically, catch duplicate bill numbers, and sync approved vouchers into Tally or SAP.",
    icon: <Building2 className="h-4.5 w-4.5" />,
    href: "/upload?sample=invoice",
    cta: "Try Tax Invoice flow",
  },
  {
    num: "02",
    title: "KYC Onboarding",
    metric: "Under 5s identity verification & masking",
    desc: "Extract applicant name, DOB, PAN, and residential address while enforcing automatic UIDAI masking on the first 8 Aadhaar digits.",
    icon: <UserCheck className="h-4.5 w-4.5" />,
    href: "/upload?sample=kyc",
    cta: "Try KYC flow",
  },
  {
    num: "03",
    title: "Loan Processing",
    metric: "68% reduction in underwriting TAT",
    desc: "Ingest MSME loan forms, Udyam certificates, and multi-page corporate bank statements into cashflow-ready underwriting summaries.",
    icon: <Landmark className="h-4.5 w-4.5" />,
    href: "/upload?sample=bank_statement",
    cta: "Try Bank Statement flow",
  },
];

export function UseCasesSection() {
  return (
    <section
      id="use-cases"
      className="py-24 sm:py-32 max-w-[1280px] mx-auto px-4 sm:px-8"
    >
      <div className="max-w-2xl mb-14 pb-6 border-b border-border">
        <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-muted mb-3">
          04 — Enterprise Use Cases
        </p>
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Designed for high-volume{" "}
          <span className="font-serif italic font-normal text-accent">
            revenue workflows
          </span>
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {USE_CASES.map((item, idx) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, delay: idx * 0.08 }}
          >
            <TiltSpotlightCard className="h-full">
              <div className="flex flex-col h-full justify-between gap-7">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="h-10 w-10 rounded-[10px] bg-surface-subtle border border-border text-ink flex items-center justify-center">
                      {item.icon}
                    </span>
                    <span className="text-xs font-mono text-muted">{item.num}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-ink tracking-tight">{item.title}</h3>
                  <p className="mt-2.5 text-xs font-mono font-medium text-accent-hover">
                    {item.metric}
                  </p>
                  <p className="mt-3 text-sm text-muted leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <Link
                  href={item.href}
                  className="inline-flex items-center justify-between text-xs font-semibold text-ink hover:text-accent pt-3.5 border-t border-border transition-colors"
                >
                  <span>{item.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </TiltSpotlightCard>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
