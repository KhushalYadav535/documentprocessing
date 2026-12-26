"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, UploadCloud } from "lucide-react";
import { BrandMark } from "@/components/atoms/BrandMark";
import { Button } from "@/components/atoms/Button";
import { Tooltip } from "@/components/atoms/Tooltip";

const SOLUTION_SUITES = [
  { name: "Document & Data Automation", active: true, href: "/dashboard" },
  { name: "Conversational AI Copilots", active: false },
  { name: "Voice & Support Agents", active: false },
  { name: "Enterprise Knowledge RAG", active: false },
  { name: "Workflow Orchestration", active: false },
  { name: "Predictive Ops Analytics", active: false },
];

export function LandingCtaAndFooter() {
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

      {/* Architectural Footer */}
      <footer className="border-t border-border bg-surface pt-14 pb-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-border">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-[9px] bg-ink text-white flex items-center justify-center">
                  <BrandMark className="h-4 w-4" />
                </span>
                <span className="text-base font-semibold text-ink tracking-tight">
                  Sentient Digital
                </span>
              </div>
              <p className="text-sm text-muted max-w-sm leading-relaxed">
                Enterprise automation suites engineered for high-compliance Indian finance, logistics, and lending operations.
              </p>
              <p className="text-xs font-mono text-muted-light">
                sentientdigital.in/solutions
              </p>
            </div>

            <div className="md:col-span-4">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted mb-3.5">
                Sentient Solution Suites
              </p>
              <ul className="space-y-2.5 text-sm">
                {SOLUTION_SUITES.map((s) => (
                  <li key={s.name}>
                    {s.active && s.href ? (
                      <Link
                        href={s.href}
                        className="font-medium text-ink hover:text-accent inline-flex items-center gap-2 transition-colors"
                      >
                        <span>{s.name}</span>
                        <span className="text-[10px] font-mono uppercase text-accent">
                          Live
                        </span>
                      </Link>
                    ) : (
                      <Tooltip content="Coming soon — Document Automation live now">
                        <span className="text-muted cursor-help hover:text-ink-secondary transition-colors">
                          {s.name}
                        </span>
                      </Tooltip>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted mb-3.5">
                Demo Workspace
              </p>
              <ul className="space-y-2.5 text-sm text-ink-secondary">
                <li>
                  <Link href="/dashboard" className="hover:text-ink transition-colors">
                    Operations Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/upload" className="hover:text-ink transition-colors">
                    Upload &amp; Extract
                  </Link>
                </li>
                <li>
                  <Link href="/documents" className="hover:text-ink transition-colors">
                    Document Register
                  </Link>
                </li>
                <li>
                  <Link href="/search" className="hover:text-ink transition-colors">
                    Intelligent Search
                  </Link>
                </li>
                <li>
                  <Link href="/settings" className="hover:text-ink transition-colors">
                    Demo Controls
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
            <p>Demo environment — sample data, no real documents are processed.</p>
            <p>© {new Date().getFullYear()} Sentient Digital. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
