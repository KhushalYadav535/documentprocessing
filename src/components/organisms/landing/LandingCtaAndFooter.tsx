"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUp, ArrowUpRight, UploadCloud } from "lucide-react";
import { BrandMark } from "@/components/atoms/BrandMark";
import { Button } from "@/components/atoms/Button";

const SOLUTION_SUITES = [
  { name: "Document & Data Automation", active: true, href: "/dashboard" },
  { name: "Conversational AI Copilots", active: false },
  { name: "Voice & Support Agents", active: false },
  { name: "Enterprise Knowledge RAG", active: false },
  { name: "Workflow Orchestration", active: false },
  { name: "Predictive Ops Analytics", active: false },
];

const WORKSPACE_LINKS = [
  { label: "Operations Dashboard", href: "/dashboard" },
  { label: "Upload & Scan", href: "/upload" },
  { label: "Document Register", href: "/documents" },
  { label: "Intelligent Search", href: "/search" },
  { label: "Demo Controls", href: "/settings" },
];

const SECTION_LINKS = [
  { label: "Pipeline Reel", href: "#live-flow-cinema" },
  { label: "Architecture", href: "#how-it-works" },
  { label: "Supported Schemas", href: "#solutions" },
  { label: "Use Cases", href: "#use-cases" },
  { label: "FAQ", href: "#faq" },
];

export function LandingCtaAndFooter() {
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const handleWordmarkMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = wordmarkRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      {/* Editorial Porcelain Final CTA Band */}
      <section className="py-20 sm:py-28 max-w-[1280px] mx-auto px-4 sm:px-8">
        <div className="rounded-[24px] border border-border-strong bg-surface p-8 sm:p-14 shadow-[var(--sd-shadow-paper)] flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-muted mb-3">
              READY IN YOUR BROWSER · ZERO SETUP
            </p>
            <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink">
              See it process{" "}
              <span className="font-serif italic font-normal text-accent">
                your document
              </span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-muted max-w-xl leading-relaxed">
              Launch the workspace with preloaded Indian GST invoices, KYC IDs, and purchase orders — or upload your own PDF to scan it live.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link href="/upload">
              <Button
                variant="secondary"
                size="lg"
                leftIcon={<UploadCloud className="h-4 w-4" />}
              >
                Upload &amp; Scan
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button
                variant="primary"
                size="lg"
                magnetic
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Launch Live Demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Modern Awwwards Architectural Footer with Monumental Typographic Brandmark */}
      <footer className="border-t border-border bg-surface pt-16 sm:pt-20 overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          {/* Upper Architectural Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-border">
            <div className="lg:col-span-4 space-y-5">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-[9px] bg-ink text-white flex items-center justify-center">
                  <BrandMark className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-ink tracking-tight">
                  Sentient Digital
                </span>
              </div>

              <p className="text-sm text-muted max-w-xs leading-relaxed">
                Enterprise automation suites built for Indian accounts payable, KYC onboarding, and credit underwriting.
              </p>

              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                <span>Client Sandbox · Browser Local</span>
              </div>
            </div>

            <div className="lg:col-span-3">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-muted mb-4">
                Solution Suites
              </p>
              <ul className="space-y-2.5 text-sm">
                {SOLUTION_SUITES.map((s) => (
                  <li key={s.name}>
                    {s.active && s.href ? (
                      <Link
                        href={s.href}
                        className="group font-medium text-ink hover:text-accent inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>{s.name}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    ) : (
                      <span className="inline-flex flex-wrap items-center gap-2 text-muted-light cursor-default select-none">
                        <span>{s.name}</span>
                        <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-mono text-muted">
                          Coming soon
                        </span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-muted mb-4">
                Demo Workspace
              </p>
              <ul className="space-y-2.5 text-sm text-ink-secondary">
                {WORKSPACE_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="hover:text-ink transition-colors inline-flex items-center gap-1"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2 flex flex-col justify-between gap-6">
              <div>
                <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-muted mb-4">
                  Index
                </p>
                <ul className="space-y-2.5 text-sm text-ink-secondary">
                  {SECTION_LINKS.map((item) => (
                    <li key={item.href}>
                      <a href={item.href} className="hover:text-ink transition-colors">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1.5 self-start text-xs font-mono uppercase tracking-[0.14em] text-muted hover:text-ink transition-colors cursor-pointer"
              >
                <span>Top</span>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Monumental Awwwards Oversized Brand Typography */}
          <div
            ref={wordmarkRef}
            onMouseMove={handleWordmarkMove}
            onMouseLeave={() => setSpot((prev) => ({ ...prev, active: false }))}
            className="relative py-10 sm:py-14 select-none overflow-hidden"
          >
            {/* Subtle cursor-following accent radial highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: spot.active ? 0.55 : 0,
                background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, var(--sd-accent-tint), transparent 68%)`,
              }}
            />

            <motion.div
              initial={{ y: 28, opacity: 0.3 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
            >
              <p
                aria-label="Sentient Digital"
                className="w-full text-[clamp(36px,10.6vw,154px)] leading-[0.9] tracking-[-0.045em] font-semibold text-ink whitespace-nowrap"
              >
                Sentient{" "}
                <span className="font-serif italic font-normal text-accent">
                  Digital
                </span>
              </p>
            </motion.div>

            <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono uppercase tracking-[0.16em] text-muted-light">
              <span>sentientdigital.in / solutions</span>
              <span>GSTIN · KYC · PO · LEDGER INTELLIGENCE</span>
            </div>
          </div>

          {/* Bottom Hairline Legal & Disclaimer Bar */}
          <div className="border-t border-border py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
            <p>Demo environment — sample data, no real documents are processed.</p>
            <p>© {new Date().getFullYear()} Sentient Digital. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
