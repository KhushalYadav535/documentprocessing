"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Play } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { ConfidenceBar } from "@/components/atoms/ConfidenceBar";
import { DocTypeBadge } from "@/components/molecules/DocTypeBadge";
import { usePrefersReducedMotion } from "@/lib/useMediaHooks";

const Hero3DCanvas = dynamic(
  () => import("./Hero3DCanvas").then((m) => m.Hero3DCanvas),
  {
    ssr: false,
    loading: () => <HeroStaticMock />,
  }
);

function HeroStaticMock() {
  return (
    <div className="relative h-[360px] sm:h-[460px] lg:h-[540px] w-full flex items-center justify-center p-4">
      <div className="relative w-full max-w-[360px] rounded-[var(--sd-radius-card)] bg-surface border border-border-strong p-6 shadow-[var(--sd-shadow-paper)] space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
          <DocTypeBadge type="Tax Invoice" />
          <span className="text-[11px] font-mono font-semibold text-ink">98%</span>
        </div>
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-muted">Supplier</p>
          <p className="mt-0.5 text-sm font-semibold text-ink">Sharma Traders Pvt Ltd</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[10px] bg-surface-subtle border border-border p-2.5">
            <p className="text-[10px] font-mono text-muted">GSTIN</p>
            <p className="text-xs font-mono font-semibold text-ink">23AAKCS4821F1Z5</p>
          </div>
          <div className="rounded-[10px] bg-surface-subtle border border-border p-2.5">
            <p className="text-[10px] font-mono text-muted">Grand Total</p>
            <p className="text-xs font-mono font-semibold text-ink">₹1,24,500</p>
          </div>
        </div>
        <ConfidenceBar confidence={98} />
      </div>
    </div>
  );
}

export function Hero3DSection() {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <section className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 overflow-hidden">
      {/* Clean Architectural Hairline Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 sd-hairline-grid opacity-55 [mask-image:radial-gradient(ellipse_at_60%_40%,black_18%,transparent_76%)]"
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left Swiss Editorial Typography Column — immediately visible on load */}
        <div className="lg:col-span-6 space-y-7">
          <motion.div
            initial={{ opacity: 0.6, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.2em] text-muted"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <span>Sentient Digital</span>
            <span className="text-border-strong">/</span>
            <span>Document Automation</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0.6, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="text-[clamp(44px,5.8vw,78px)] leading-[0.98] tracking-[-0.035em] font-semibold text-ink"
          >
            Documents in.
            <br />
            <span className="relative inline-block">
              <span className="font-serif italic font-normal text-accent pr-2">
                Structured data
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 right-2 h-[1.5px] bg-accent/45"
              />
            </span>{" "}
            out.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0.6, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="text-base sm:text-[17px] text-muted leading-relaxed max-w-lg"
          >
            Upload real GST tax invoices, KYC cards, purchase orders, or bank statements — and watch structured fields, compliance checks, and audit logs emerge in seconds.
          </motion.p>

          <motion.div
            initial={{ opacity: 0.6, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center gap-3.5 pt-1"
          >
            <Link href="/upload">
              <Button
                variant="primary"
                size="lg"
                magnetic
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Try the live demo
              </Button>
            </Link>

            <a href="#live-flow-cinema">
              <Button
                variant="secondary"
                size="lg"
                leftIcon={<Play className="h-3.5 w-3.5 text-ink fill-ink" />}
              >
                Watch full flow
              </Button>
            </a>
          </motion.div>

          {/* Editorial Hairline Metric Strip */}
          <motion.div
            initial={{ opacity: 0.6, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="pt-4 border-t border-border grid grid-cols-3 gap-4 max-w-md"
          >
            <div>
              <p className="text-lg sm:text-xl font-mono font-semibold text-ink tabular-nums">
                98.2%
              </p>
              <p className="text-[11px] text-muted">Field accuracy</p>
            </div>
            <div className="border-l border-border pl-4">
              <p className="text-lg sm:text-xl font-mono font-semibold text-ink tabular-nums">
                3.2s
              </p>
              <p className="text-[11px] text-muted">Avg. processing</p>
            </div>
            <div className="border-l border-border pl-4">
              <p className="text-lg sm:text-xl font-mono font-semibold text-ink tabular-nums">
                12 min
              </p>
              <p className="text-[11px] text-muted">Saved per doc</p>
            </div>
          </motion.div>
        </div>

        {/* Right 3D Sculptural Document Cluster */}
        <div className="lg:col-span-6 relative">
          {reducedMotion ? <HeroStaticMock /> : <Hero3DCanvas />}
        </div>
      </div>
    </section>
  );
}
