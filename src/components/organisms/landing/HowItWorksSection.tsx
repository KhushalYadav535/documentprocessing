"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { CheckCircle2, FileSearch, ScanLine, UploadCloud } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Upload or ingest",
    desc: "Drop real PDFs, photos, or connect email/S3 mailboxes. Zero template pre-training required.",
    icon: UploadCloud,
    tag: "PDF · JPG · PNG · TXT",
  },
  {
    num: "02",
    title: "Optical engine reads",
    desc: "Multi-layer parser reconstructs text rows, rotated scans, rubber stamps, and GST table grids.",
    icon: ScanLine,
    tag: "300 DPI + PDF.JS",
  },
  {
    num: "03",
    title: "Extract & validate",
    desc: "Structured fields appear with per-key confidence scores plus GSTIN, PAN, and arithmetic checks.",
    icon: FileSearch,
    tag: "GSTIN · PAN · SUMS",
  },
  {
    num: "04",
    title: "Approve & export",
    desc: "Review flagged fields inline, approve in one click, and push clean JSON or CSV into Tally or SAP.",
    icon: CheckCircle2,
    tag: "JSON · CSV · AUDIT",
  },
];

export function HowItWorksSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.78", "end 0.55"],
  });
  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="py-24 sm:py-32 max-w-[1280px] mx-auto px-4 sm:px-8"
    >
      <div className="max-w-2xl mb-14 pb-6 border-b border-border">
        <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-muted mb-3">
          01 — Architecture
        </p>
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Four deterministic stages from{" "}
          <span className="font-serif italic font-normal text-accent">
            document to ledger
          </span>
        </h2>
      </div>

      <div className="relative">
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-[1.5px] bg-border overflow-hidden"
        >
          <motion.div
            style={{ scaleX: lineScaleX, transformOrigin: "left" }}
            className="h-full w-full bg-ink"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                className="relative rounded-[var(--sd-radius-card)] bg-surface border border-border p-6 hover:border-border-strong transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-6">
                  <span className="h-10 w-10 rounded-[10px] bg-surface-subtle border border-border text-ink flex items-center justify-center">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {step.num}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">{step.desc}</p>

                <div className="mt-6 pt-3.5 border-t border-border">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
                    {step.tag}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
