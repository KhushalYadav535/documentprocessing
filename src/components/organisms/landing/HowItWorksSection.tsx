"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { CheckCircle2, FileSearch, ScanLine, UploadCloud } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Upload or ingest",
    desc: "Drop PDFs, smartphone scans, or connect email/S3 mailboxes. Zero template pre-training required.",
    icon: UploadCloud,
    tag: "PDF · JPG · PNG",
  },
  {
    num: "02",
    title: "AI reads layout (OCR)",
    desc: "Multi-layer optical engine parses rotated scans, rubber stamps, and Indian GST table grids.",
    icon: ScanLine,
    tag: "300 DPI VISION",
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
    desc: "Review flagged fields inline, approve in one click, and push clean JSON or CSV into Tally, SAP, or Zoho.",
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
      <div className="max-w-2xl mb-14">
        <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-accent">
          01 — How it works
        </p>
        <h2 className="mt-2.5 text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          From raw paperwork to{" "}
          <span className="font-serif italic font-normal text-accent">
            audit-ready
          </span>{" "}
          records in four steps
        </h2>
      </div>

      {/* Scroll-drawn connecting progress rail (desktop) */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-[2px] bg-border overflow-hidden rounded-full"
        >
          <motion.div
            style={{ scaleX: lineScaleX, transformOrigin: "left" }}
            className="h-full w-full bg-gradient-to-r from-accent via-cyan to-success"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3 }}
                className="relative rounded-[var(--sd-radius-card)] bg-surface border border-border p-6 shadow-[var(--sd-shadow-card)] hover:shadow-[var(--sd-shadow-card-hover)] transition-shadow"
              >
                <div className="flex items-center justify-between gap-2 mb-5">
                  <motion.div
                    initial={{ scale: 0.85 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ type: "spring", stiffness: 360, damping: 20, delay: idx * 0.08 }}
                    className="relative h-11 w-11 rounded-[14px] bg-accent-tint border border-accent-tint-border text-accent flex items-center justify-center"
                  >
                    <Icon className="h-5 w-5" />
                  </motion.div>
                  <span className="font-mono text-xs font-semibold text-muted-light">
                    {step.num}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">{step.desc}</p>

                <div className="mt-5 pt-3 border-t border-border">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-accent-hover">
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
