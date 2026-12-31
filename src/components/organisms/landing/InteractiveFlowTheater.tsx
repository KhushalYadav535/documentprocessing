"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  FileCheck2,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { ConfidenceBar } from "@/components/atoms/ConfidenceBar";
import { usePrefersReducedMotion } from "@/lib/useMediaHooks";
import { cn } from "@/lib/utils";

interface SceneMeta {
  id: string;
  num: string;
  label: string;
  durationMs: number;
  caption: string;
}

const SCENES: SceneMeta[] = [
  {
    id: "upload",
    num: "01",
    label: "Upload",
    durationMs: 3400,
    caption: "Drop PDF/JPG or select sample invoice",
  },
  {
    id: "ocr",
    num: "02",
    label: "Optical Scan",
    durationMs: 3600,
    caption: "Reads text layer & locks field regions",
  },
  {
    id: "extract",
    num: "03",
    label: "Extract",
    durationMs: 3800,
    caption: "Structures attributes with confidence scores",
  },
  {
    id: "validate",
    num: "04",
    label: "Validate & JSON",
    durationMs: 3600,
    caption: "Verifies GSTIN, totals & emits JSON",
  },
  {
    id: "approve",
    num: "05",
    label: "Approve & Sync",
    durationMs: 3600,
    caption: "Signs off audit log & queues ERP sync",
  },
];

const TOTAL_DURATION_MS = SCENES.reduce((acc, s) => acc + s.durationMs, 0);

function formatSec(ms: number): string {
  const sec = Math.min(18, Math.floor(ms / 1000));
  return `00:${sec.toString().padStart(2, "0")}`;
}

export function InteractiveFlowTheater() {
  const reducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneElapsed, setSceneElapsed] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView || reducedMotion) return;

    let last = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;

      setSceneElapsed((prev) => {
        const currentDuration = SCENES[sceneIdx].durationMs;
        if (prev + dt >= currentDuration) {
          setSceneIdx((s) => (s + 1) % SCENES.length);
          return 0;
        }
        return prev + dt;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, inView, sceneIdx, reducedMotion]);

  const elapsedBeforeCurrent = SCENES.slice(0, sceneIdx).reduce(
    (acc, s) => acc + s.durationMs,
    0
  );
  const totalElapsed = elapsedBeforeCurrent + sceneElapsed;
  const globalProgressPct = Math.min(100, (totalElapsed / TOTAL_DURATION_MS) * 100);
  const activeScene = SCENES[sceneIdx];

  const jumpToScene = (idx: number) => {
    setSceneIdx(idx);
    setSceneElapsed(0);
  };

  return (
    <section
      id="live-flow-cinema"
      ref={containerRef}
      className="py-24 sm:py-32 max-w-[1280px] mx-auto px-4 sm:px-8"
    >
      {/* Swiss Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 pb-6 border-b border-border">
        <div className="max-w-2xl">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-muted mb-3">
            00 — End-to-End Pipeline Walkthrough
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] leading-[1.08] font-semibold tracking-tight text-ink">
            From raw PDF drop to{" "}
            <span className="font-serif italic font-normal text-accent">
              audit-ready
            </span>{" "}
            ERP payload
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link href="/upload?sample=invoice">
            <Button
              variant="primary"
              size="md"
              magnetic
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Run This Flow Live
            </Button>
          </Link>
        </div>
      </div>

      {/* Architectural Cinema Frame */}
      <div className="rounded-[var(--sd-radius-card)] border border-border-strong bg-surface shadow-[var(--sd-shadow-paper)] overflow-hidden">
        {/* Minimal Window Chrome */}
        <div className="h-12 px-4 sm:px-6 border-b border-border bg-surface flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-muted truncate">
              PIPELINE REEL · {activeScene.num} / 05 — {activeScene.label.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[9px] border border-border bg-surface-subtle text-xs font-medium text-ink hover:bg-surface-hover transition-colors cursor-pointer"
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-ink" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-ink fill-ink" />
                  <span>Play</span>
                </>
              )}
            </button>
            <button
              type="button"
              aria-label="Restart walkthrough"
              onClick={() => {
                jumpToScene(0);
                setPlaying(true);
              }}
              className="inline-flex items-center justify-center h-8 w-8 rounded-[9px] border border-border bg-surface-subtle text-muted hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Hairline Stage */}
        <div className="relative min-h-[420px] sm:min-h-[450px] bg-bg/75 sd-hairline-grid p-4 sm:p-8 flex items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait">
            {/* SCENE 1: UPLOAD DROP */}
            {sceneIdx === 0 && (
              <motion.div
                key="scene-upload"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-xl"
              >
                <div className="rounded-[18px] border border-dashed border-border-strong bg-surface p-8 sm:p-10 text-center shadow-[var(--sd-shadow-card)]">
                  <div className="mx-auto h-12 w-12 rounded-xl bg-surface-subtle border border-border text-ink flex items-center justify-center">
                    <UploadCloud className="h-6 w-6" />
                  </div>

                  <h3 className="mt-4 text-base font-semibold text-ink">
                    Document Dropped into Ingestion Queue
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    Reading PDF text stream &amp; detecting schema layout...
                  </p>

                  <motion.div
                    initial={{ y: -24, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-6 rounded-[12px] border border-border-strong bg-surface-subtle px-4 py-3 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileCheck2 className="h-4.5 w-4.5 text-accent shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                          Sharma_Traders_INV-2026-0418.pdf
                        </p>
                        <p className="text-[11px] font-mono text-muted">
                          412 KB · Tax Invoice Classified
                        </p>
                      </div>
                    </div>
                    <Badge tone="accent">Ingested</Badge>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* SCENE 2: OPTICAL SCAN */}
            {sceneIdx === 1 && (
              <motion.div
                key="scene-ocr"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-xl"
              >
                <div className="relative rounded-[18px] bg-surface border border-border-strong p-6 sm:p-7 shadow-[var(--sd-shadow-paper)] overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-widest text-muted">
                        300 DPI OPTICAL LAYER
                      </p>
                      <p className="text-base font-semibold text-ink">
                        Sharma Traders Pvt Ltd
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-ink-secondary">
                      <ScanLine className="h-3.5 w-3.5 text-accent" /> Scanning
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {[
                      { k: "Supplier GSTIN", v: "23AAKCS4821F1ZJ", delay: 0.2 },
                      { k: "Invoice No.", v: "INV-2026-0418", delay: 0.4 },
                      { k: "Invoice Date", v: "2026-12-24", delay: 0.6 },
                      { k: "Taxable Value", v: "₹1,05,508", delay: 0.8 },
                    ].map((box) => (
                      <motion.div
                        key={box.k}
                        initial={{ borderColor: "var(--sd-border)" }}
                        animate={{ borderColor: "var(--sd-accent)" }}
                        transition={{ duration: 0.35, delay: box.delay }}
                        className="rounded-[10px] border bg-surface-subtle p-2.5"
                      >
                        <p className="text-[10px] font-mono uppercase text-muted">
                          {box.k}
                        </p>
                        <p className="mt-0.5 text-xs font-mono font-semibold text-ink">
                          {box.v}
                        </p>
                      </motion.div>
                    ))}
                  </div>

                  <div className="rounded-[10px] border border-border-strong bg-surface-subtle p-3 flex items-center justify-between">
                    <span className="text-xs font-mono text-muted">
                      GRAND TOTAL (18% GST)
                    </span>
                    <span className="text-base font-mono font-bold text-ink">
                      ₹1,24,500
                    </span>
                  </div>

                  {!reducedMotion && (
                    <motion.div
                      aria-hidden="true"
                      initial={{ top: "6%" }}
                      animate={{ top: ["6%", "92%", "16%"] }}
                      transition={{ duration: 2.8, ease: "easeInOut" }}
                      className="pointer-events-none absolute inset-x-0 h-[2px] bg-accent shadow-[0_0_16px_var(--sd-accent)]"
                    />
                  )}
                </div>
              </motion.div>
            )}

            {/* SCENE 3: SPLIT-SCREEN EXTRACTION */}
            {sceneIdx === 2 && (
              <motion.div
                key="scene-extract"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                <div className="md:col-span-5 rounded-[16px] bg-surface border border-border-strong p-4 shadow-[var(--sd-shadow-card)] space-y-2.5">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="text-[11px] font-mono uppercase text-muted">
                      SOURCE SHEET
                    </span>
                    <span className="text-[11px] font-mono text-ink font-semibold">
                      7 FIELDS
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="rounded-[8px] border border-accent bg-accent-tint/35 p-2.5">
                      <span className="text-[10px] font-mono text-muted block">Supplier</span>
                      <span className="font-semibold text-ink">Sharma Traders Pvt Ltd</span>
                    </div>
                    <div className="rounded-[8px] border border-border-strong bg-surface-subtle p-2.5">
                      <span className="text-[10px] font-mono text-muted block">GSTIN</span>
                      <span className="font-mono font-semibold text-ink">23AAKCS4821F1ZJ</span>
                    </div>
                    <div className="rounded-[8px] border border-accent bg-accent-tint/35 p-2.5 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-muted">Grand Total</span>
                      <span className="font-mono font-bold text-ink">₹1,24,500</span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-7 rounded-[16px] bg-surface border border-border-strong p-4 sm:p-5 shadow-[var(--sd-shadow-card)] space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="text-xs font-semibold text-ink">
                      Structured Attributes
                    </span>
                    <span className="text-[11px] font-mono text-success-ink font-semibold">
                      3.1s Latency
                    </span>
                  </div>

                  {[
                    { label: "Supplier Name", val: "Sharma Traders Pvt Ltd", conf: 99, delay: 0.1 },
                    { label: "Supplier GSTIN", val: "23AAKCS4821F1ZJ", conf: 98, delay: 0.25 },
                    { label: "Invoice Number", val: "INV-2026-0418", conf: 97, delay: 0.4 },
                    { label: "Grand Total", val: "₹1,24,500", conf: 97, delay: 0.55 },
                  ].map((row) => (
                    <motion.div
                      key={row.label}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, delay: row.delay }}
                      className="rounded-[10px] border border-border bg-surface-subtle/60 px-3 py-2 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono text-muted">{row.label}</p>
                        <p className="text-xs font-mono font-semibold text-ink truncate">
                          {row.val}
                        </p>
                      </div>
                      <ConfidenceBar confidence={row.conf} className="w-28 shrink-0" />
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* SCENE 4: VALIDATION & JSON */}
            {sceneIdx === 3 && (
              <motion.div
                key="scene-validate"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch"
              >
                <div className="md:col-span-6 rounded-[16px] bg-surface border border-border-strong p-4 sm:p-5 shadow-[var(--sd-shadow-card)] space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <ShieldCheck className="h-4 w-4 text-success" />
                      Compliance Checks
                    </span>
                    <Badge tone="success">4/4 Passed</Badge>
                  </div>
                  {[
                    { title: "GSTIN Checksum (MP 23)", note: "23AAKCS4821F1ZJ valid" },
                    { title: "Taxable + 18% GST = Total", note: "₹1,05,508 + ₹18,992 = ₹1,24,500" },
                    { title: "Duplicate Invoice Check", note: "No prior entry for INV-2026-0418" },
                  ].map((chk, idx) => (
                    <motion.div
                      key={chk.title}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: idx * 0.18 }}
                      className="rounded-[10px] border border-border bg-surface-subtle p-2.5 flex items-start gap-2.5"
                    >
                      <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-ink">{chk.title}</p>
                        <p className="text-[11px] font-mono text-muted">{chk.note}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="md:col-span-6 rounded-[16px] bg-code-bg text-code-ink p-4 sm:p-5 shadow-[var(--sd-shadow-card)] flex flex-col justify-between">
                  <div className="flex items-center justify-between border-b border-code-surface pb-2.5 mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-code-muted">
                      <Code2 className="h-3.5 w-3.5 text-code-key" />
                      ERP_PAYLOAD.json
                    </span>
                    <span className="text-[10px] font-mono text-code-string">READY</span>
                  </div>
                  <pre className="text-[11px] font-mono leading-relaxed overflow-x-auto">
                    <code>{`{
  "type": "Tax Invoice",
  "invoiceNo": "INV-2026-0418",
  "gstin": "23AAKCS4821F1ZJ",
  "grandTotal": 124500,
  "currency": "INR",
  "confidence": 97,
  "validationsPassed": true
}`}</code>
                  </pre>
                </div>
              </motion.div>
            )}

            {/* SCENE 5: APPROVE & SYNC */}
            {sceneIdx === 4 && (
              <motion.div
                key="scene-approve"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-2xl"
              >
                <div className="rounded-[18px] bg-surface border border-border-strong p-5 sm:p-6 shadow-[var(--sd-shadow-paper)] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Sharma_Traders_INV-2026-0418.pdf
                      </p>
                      <p className="text-xs text-muted">
                        Sharma Traders Pvt Ltd · ₹1,24,500
                      </p>
                    </div>
                    <Badge tone="success">Approved &amp; Synced</Badge>
                  </div>

                  <div className="space-y-2 text-xs">
                    {[
                      { tag: "Uploaded", who: "AP Desk", time: "0.0s", delay: 0.1 },
                      { tag: "Processed", who: "Sentient OCR Engine", time: "3.1s", delay: 0.22 },
                      { tag: "Approved", who: "Finance Lead · ERP Synced", time: "4.0s", delay: 0.36 },
                    ].map((ev) => (
                      <motion.div
                        key={ev.tag}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.25, delay: ev.delay }}
                        className="flex items-center justify-between rounded-[10px] border border-border bg-surface-subtle px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-4.5 w-4.5 rounded-full bg-success text-white flex items-center justify-center">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                          <span className="font-semibold text-ink">{ev.tag}</span>
                          <span className="text-muted">· {ev.who}</span>
                        </div>
                        <span className="font-mono text-muted-light">{ev.time}</span>
                      </motion.div>
                    ))}
                  </div>

                  <div className="rounded-[10px] border border-success-border bg-success-tint px-4 py-2.5 flex items-center justify-between text-xs text-success-ink font-medium">
                    <span>Voucher queued to Tally / SAP ERP</span>
                    <span className="font-mono font-semibold">12 min saved</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Clean Bottom Scrubber & Chapters */}
        <div className="border-t border-border bg-surface px-4 sm:px-6 py-4 space-y-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] font-medium text-ink tabular-nums w-24 shrink-0">
              {formatSec(totalElapsed)} / 00:18
            </span>
            <div className="relative flex-1 h-1.5 rounded-full bg-surface-hover overflow-hidden">
              <div
                style={{ width: `${globalProgressPct}%` }}
                className="h-full rounded-full bg-ink transition-[width] duration-75"
              />
            </div>
            <span className="hidden sm:inline text-xs text-muted truncate max-w-[260px]">
              {activeScene.caption}
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {SCENES.map((s, idx) => {
              const isActive = idx === sceneIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jumpToScene(idx)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[9px] border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer",
                    isActive
                      ? "border-ink bg-ink text-white"
                      : "border-border bg-surface-subtle text-muted hover:text-ink hover:border-border-strong"
                  )}
                >
                  <span className="font-mono text-[10px] opacity-75">{s.num}</span>
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
