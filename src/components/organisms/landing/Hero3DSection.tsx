"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { ConfidenceBar } from "@/components/atoms/ConfidenceBar";
import { DocTypeBadge } from "@/components/molecules/DocTypeBadge";
import { usePrefersReducedMotion } from "@/lib/useMediaHooks";

const ShaderAuroraBg = dynamic(
  () => import("./ShaderAuroraBg").then((m) => m.ShaderAuroraBg),
  { ssr: false }
);

const Hero3DCanvas = dynamic(
  () => import("./Hero3DCanvas").then((m) => m.Hero3DCanvas),
  {
    ssr: false,
    loading: () => <HeroStaticMock />,
  }
);

function HeroStaticMock() {
  return (
    <div className="relative h-[340px] sm:h-[460px] lg:h-[540px] w-full flex items-center justify-center p-4">
      <div className="relative w-full max-w-[380px] rounded-[var(--sd-radius-card)] bg-surface border border-border-strong p-6 shadow-[var(--sd-shadow-paper)]">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
          <DocTypeBadge type="Tax Invoice" />
          <Badge tone="success">98% Confidence</Badge>
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted">Supplier</p>
            <p className="text-sm font-semibold text-ink">Sharma Traders Pvt Ltd</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[10px] bg-surface-subtle border border-border p-2.5">
              <p className="text-[10px] text-muted">GSTIN</p>
              <p className="text-xs font-mono font-semibold text-ink">23AAKCS4821F1Z5</p>
            </div>
            <div className="rounded-[10px] bg-surface-subtle border border-border p-2.5">
              <p className="text-[10px] text-muted">Grand Total</p>
              <p className="text-xs font-mono font-semibold text-ink">₹1,24,500</p>
            </div>
          </div>
          <div className="pt-1">
            <div className="flex items-center justify-between text-xs text-muted mb-1">
              <span>Extraction Confidence</span>
              <span className="font-mono text-ink">3.1s</span>
            </div>
            <ConfidenceBar confidence={98} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ClipRevealWord({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <span className="inline-block overflow-hidden align-bottom pb-1">
      <motion.span
        initial={{ y: "105%", opacity: 0 }}
        animate={{ y: "0%", opacity: 1 }}
        transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
        className="inline-block"
      >
        {children}
      </motion.span>
    </span>
  );
}

export function Hero3DSection() {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <section className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 overflow-hidden">
      {/* Light-mode GLSL Shader Aurora + Faint Dot Grid */}
      <ShaderAuroraBg />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 sd-dot-grid opacity-35 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]"
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-accent-tint-border bg-surface/90 backdrop-blur-xs px-3.5 py-1.5 text-xs font-medium text-accent-hover shadow-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>Document &amp; Data Automation</span>
            <span className="h-1 w-1 rounded-full bg-accent" />
            <span className="font-mono text-[11px] text-muted">LIVE SANDBOX</span>
          </motion.div>

          <h1 className="text-[clamp(40px,5.6vw,70px)] leading-[1.03] tracking-[-0.03em] font-semibold text-ink">
            <ClipRevealWord delay={0.04}>Documents</ClipRevealWord>{" "}
            <ClipRevealWord delay={0.1}>in.</ClipRevealWord>
            <br />
            <span className="relative inline-block">
              <ClipRevealWord delay={0.18}>
                <span className="font-serif italic font-normal text-accent pr-2">
                  Structured data
                </span>
              </ClipRevealWord>
              {/* Hand-drawn animated SVG underline (PRD §11.2) */}
              <svg
                viewBox="0 0 340 18"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 left-0 w-full h-3.5"
                preserveAspectRatio="none"
              >
                <motion.path
                  d="M4 12 C 95 4, 225 4, 336 11"
                  stroke="var(--sd-cyan)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.9, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
            </span>{" "}
            <ClipRevealWord delay={0.26}>out.</ClipRevealWord>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.28 }}
            className="text-base sm:text-lg text-muted leading-relaxed max-w-xl"
          >
            Turn GST tax invoices, KYC cards, purchase orders, and bank statements into
            verified ERP-ready JSON — complete with GSTIN checksums, confidence bars, and audit logs.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.36 }}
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
                leftIcon={<Play className="h-3.5 w-3.5 text-accent fill-accent" />}
              >
                Watch full flow
              </Button>
            </a>
          </motion.div>

          {/* Trust Metric Row */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.46 }}
            className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-ink-secondary"
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <strong className="font-mono font-semibold text-ink">98.2%</strong> extraction accuracy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <strong className="font-mono font-semibold text-ink">3.2s</strong> avg processing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <strong className="font-mono font-semibold text-ink">12 min</strong> saved per doc
            </span>
          </motion.div>
        </div>

        {/* Right 3D Interactive Scene */}
        <div className="lg:col-span-6 relative">
          {reducedMotion ? <HeroStaticMock /> : <Hero3DCanvas />}
        </div>
      </div>
    </section>
  );
}
