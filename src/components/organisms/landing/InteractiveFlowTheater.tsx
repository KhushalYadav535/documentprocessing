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
  Sparkles,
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
  cursor: { x: string; y: string; click?: boolean };
}

const SCENES: SceneMeta[] = [
  {
    id: "upload",
    num: "01",
    label: "Upload Drop",
    durationMs: 3400,
    caption: "Drag & drop PDF/JPG or select sample invoice",
    cursor: { x: "52%", y: "48%", click: true },
  },
  {
    id: "ocr",
    num: "02",
    label: "Laser OCR",
    durationMs: 3600,
    caption: "Optical engine reads text layers & locks GSTIN regions",
    cursor: { x: "62%", y: "36%" },
  },
  {
    id: "extract",
    num: "03",
    label: "Extract Fields",
    durationMs: 3800,
    caption: "Key-values structured with per-field confidence bars",
    cursor: { x: "76%", y: "58%" },
  },
  {
    id: "validate",
    num: "04",
    label: "Validate & JSON",
    durationMs: 3600,
    caption: "GSTIN regex, tax arithmetic & duplicate checks pass",
    cursor: { x: "28%", y: "44%" },
  },
  {
    id: "approve",
    num: "05",
    label: "Approve & Sync",
    durationMs: 3600,
    caption: "One-click approval updates audit trail & ERP payload",
    cursor: { x: "80%", y: "22%", click: true },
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

  // Start playing cleanly only when visible in viewport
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
      className="py-20 sm:py-28 max-w-[1280px] mx-auto px-4 sm:px-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent-tint-border bg-accent-tint/70 px-3 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-accent-hover mb-3">
            <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
            End-to-End Automated Reel · 00:18
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-[42px] leading-[1.12] font-semibold tracking-tight text-ink">
            Watch one document flow into{" "}
            <span className="font-serif italic font-normal text-accent">
              verified ERP data
            </span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted max-w-xl">
            See the complete lifecycle play out in real time — from raw PDF drop and laser OCR scanning to GSTIN validation and audit-logged approval.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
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

      {/* Interactive Cinema Frame */}
      <div className="relative">
        {/* Ambient Studio Light Halo behind Cinema Card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 -z-10 rounded-[36px] bg-gradient-to-tr from-accent/12 via-cyan/12 to-transparent blur-2xl"
        />

        <div className="rounded-[24px] border border-border-strong bg-surface shadow-[var(--sd-shadow-paper)] overflow-hidden">
          {/* Top Cinema Chrome Bar */}
          <div className="h-12 px-4 sm:px-5 border-b border-border bg-surface-subtle/90 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
              </div>
              <div className="rounded-full bg-surface border border-border px-3 py-1 text-[11px] font-mono text-muted truncate max-w-[240px] sm:max-w-sm">
                sentientdigital.in / pipeline / {activeScene.id}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Badge tone="accent" className="hidden sm:inline-flex">
                Scene {activeScene.num} / 05
              </Badge>
              <button
                type="button"
                aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[10px] border border-border bg-surface text-xs font-medium text-ink hover:bg-surface-hover transition-colors cursor-pointer"
              >
                {playing ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-accent" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-accent fill-accent" />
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
                className="inline-flex items-center justify-center h-8 w-8 rounded-[10px] border border-border bg-surface text-muted hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Animated Stage Canvas */}
          <div className="relative min-h-[440px] sm:min-h-[470px] bg-bg/70 sd-hairline-grid p-4 sm:p-8 flex items-center justify-center overflow-hidden">
            {/* Animated Cursor Indicator */}
            {!reducedMotion && (
              <motion.div
                aria-hidden="true"
                animate={{
                  left: activeScene.cursor.x,
                  top: activeScene.cursor.y,
                }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none hidden md:block absolute z-30 -translate-x-1 -translate-y-1"
              >
                {activeScene.cursor.click && (
                  <motion.span
                    key={`${activeScene.id}-ripple`}
                    initial={{ scale: 0.3, opacity: 0.85 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ duration: 0.9, delay: 0.55 }}
                    className="absolute -left-3 -top-3 h-8 w-8 rounded-full border-2 border-accent"
                  />
                )}
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="drop-shadow-md"
                >
                  <path
                    d="M5 3L19 11L12.5 13.2L10.2 19.5L5 3Z"
                    fill="var(--sd-ink)"
                    stroke="var(--sd-surface)"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.div>
            )}

            <AnimatePresence mode="wait">
              {/* SCENE 1: UPLOAD DROP */}
              {sceneIdx === 0 && (
                <motion.div
                  key="scene-upload"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="w-full max-w-2xl"
                >
                  <div className="rounded-[20px] border-2 border-dashed border-accent bg-surface p-8 sm:p-10 text-center shadow-[var(--sd-shadow-card)] relative overflow-hidden">
                    <motion.div
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: [0.95, 1.05, 1], opacity: 1 }}
                      transition={{ duration: 0.6 }}
                      className="mx-auto h-14 w-14 rounded-2xl bg-accent-tint border border-accent-tint-border text-accent flex items-center justify-center"
                    >
                      <UploadCloud className="h-7 w-7" />
                    </motion.div>

                    <h3 className="mt-4 text-lg font-semibold text-ink">
                      Document Received in Dropzone
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      Auto-classifying document type and queuing OCR pipeline...
                    </p>

                    {/* Animated File Pill Landing */}
                    <motion.div
                      initial={{ y: -36, x: 40, opacity: 0, scale: 0.92 }}
                      animate={{ y: 0, x: 0, opacity: 1, scale: 1 }}
                      transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-6 mx-auto max-w-md rounded-[14px] border border-accent-tint-border bg-accent-tint/50 px-4 py-3 flex items-center justify-between gap-3 shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0 text-left">
                        <span className="h-9 w-9 rounded-[10px] bg-surface border border-border text-accent flex items-center justify-center shrink-0">
                          <FileCheck2 className="h-4.5 w-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                            Sharma_Traders_INV-2026-0418.pdf
                          </p>
                          <p className="text-[11px] font-mono text-muted">
                            412 KB · Tax Invoice Detected
                          </p>
                        </div>
                      </div>
                      <Badge tone="accent">Queued</Badge>
                    </motion.div>
                  </div>
                </motion.div>
              )}

              {/* SCENE 2: LASER OCR SCAN */}
              {sceneIdx === 1 && (
                <motion.div
                  key="scene-ocr"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.35 }}
                  className="w-full max-w-xl"
                >
                  <div className="relative rounded-[18px] bg-surface border border-border-strong p-6 sm:p-7 shadow-[var(--sd-shadow-paper)] overflow-hidden">
                    <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                      <div>
                        <p className="text-[10px] font-mono uppercase tracking-widest text-accent font-semibold">
                          TAX INVOICE · 300 DPI OCR LAYER
                        </p>
                        <p className="text-base font-semibold text-ink">
                          Sharma Traders Pvt Ltd
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-tint border border-cyan-tint-border px-2.5 py-1 text-[11px] font-mono text-cyan-hover">
                        <ScanLine className="h-3.5 w-3.5" /> Scanning
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      {[
                        { k: "Supplier GSTIN", v: "23AAKCS4821F1Z5", delay: 0.25 },
                        { k: "Invoice No.", v: "ST/26-27/0418", delay: 0.45 },
                        { k: "Invoice Date", v: "2026-12-24", delay: 0.65 },
                        { k: "Taxable Value", v: "₹1,05,508", delay: 0.85 },
                      ].map((box) => (
                        <motion.div
                          key={box.k}
                          initial={{ borderColor: "var(--sd-border)", backgroundColor: "var(--sd-surface-subtle)" }}
                          animate={{
                            borderColor: "var(--sd-accent)",
                            backgroundColor: "var(--sd-accent-tint)",
                          }}
                          transition={{ duration: 0.35, delay: box.delay }}
                          className="rounded-[10px] border p-2.5"
                        >
                          <p className="text-[10px] uppercase tracking-wider text-muted">
                            {box.k}
                          </p>
                          <p className="mt-0.5 text-xs font-mono font-semibold text-ink">
                            {box.v}
                          </p>
                        </motion.div>
                      ))}
                    </div>

                    <motion.div
                      initial={{ opacity: 0.4 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.4, delay: 1.05 }}
                      className="rounded-[12px] border border-accent-tint-border bg-accent-tint/60 p-3 flex items-center justify-between"
                    >
                      <span className="text-xs font-medium text-accent-hover">
                        Grand Total (incl. 18% GST)
                      </span>
                      <span className="text-base font-mono font-bold text-ink">
                        ₹1,24,500
                      </span>
                    </motion.div>

                    {/* Sweeping Optical Laser Beam */}
                    {!reducedMotion && (
                      <motion.div
                        aria-hidden="true"
                        initial={{ top: "4%" }}
                        animate={{ top: ["4%", "92%", "14%"] }}
                        transition={{ duration: 2.8, ease: "easeInOut" }}
                        className="pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-accent via-cyan to-accent shadow-[0_0_24px_var(--sd-cyan)]"
                      />
                    )}
                  </div>
                </motion.div>
              )}

              {/* SCENE 3: SPLIT-SCREEN EXTRACTION */}
              {sceneIdx === 2 && (
                <motion.div
                  key="scene-extract"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                >
                  <div className="md:col-span-5 rounded-[16px] bg-surface border border-border-strong p-4 shadow-[var(--sd-shadow-card)] space-y-2.5">
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <span className="text-[11px] font-mono font-semibold text-accent">
                        SOURCE SHEET
                      </span>
                      <Badge tone="accent" dot={false}>
                        7 Fields Locked
                      </Badge>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="rounded-[8px] border border-accent bg-accent-tint/50 p-2">
                        <span className="text-[10px] text-muted block">Supplier</span>
                        <span className="font-semibold text-ink">Sharma Traders Pvt Ltd</span>
                      </div>
                      <div className="rounded-[8px] border border-cyan bg-cyan-tint/45 p-2">
                        <span className="text-[10px] text-muted block">GSTIN</span>
                        <span className="font-mono font-semibold text-ink">23AAKCS4821F1Z5</span>
                      </div>
                      <div className="rounded-[8px] border border-accent bg-accent-tint/50 p-2 flex items-center justify-between">
                        <span className="text-[10px] text-muted">Grand Total</span>
                        <span className="font-mono font-bold text-ink">₹1,24,500</span>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-7 rounded-[16px] bg-surface border border-border p-4 sm:p-5 shadow-[var(--sd-shadow-card)] space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-border">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        Extracted Structured Fields
                      </span>
                      <span className="text-[11px] font-mono text-success-ink font-semibold">
                        Processed in 3.1s
                      </span>
                    </div>

                    {[
                      { label: "Supplier Name", val: "Sharma Traders Pvt Ltd", conf: 99, delay: 0.1 },
                      { label: "Supplier GSTIN", val: "23AAKCS4821F1Z5", conf: 98, delay: 0.25 },
                      { label: "Invoice Number", val: "ST/26-27/0418", conf: 97, delay: 0.4 },
                      { label: "Grand Total", val: "₹1,24,500", conf: 97, delay: 0.55 },
                    ].map((row) => (
                      <motion.div
                        key={row.label}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: row.delay }}
                        className="rounded-[10px] border border-border bg-surface-subtle/70 px-3 py-2 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] text-muted">{row.label}</p>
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
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch"
                >
                  <div className="md:col-span-6 rounded-[16px] bg-surface border border-border p-4 sm:p-5 shadow-[var(--sd-shadow-card)] space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-border">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <ShieldCheck className="h-4 w-4 text-success" />
                        Automated Compliance Guard
                      </span>
                      <Badge tone="success">4/4 Passed</Badge>
                    </div>
                    {[
                      { title: "GSTIN Checksum (MP 23)", note: "23AAKCS4821F1Z5 valid" },
                      { title: "Taxable + 18% GST = Total", note: "₹1,05,508 + ₹18,992 = ₹1,24,500" },
                      { title: "Duplicate Invoice Check", note: "No prior entry for ST/26-27/0418" },
                    ].map((chk, idx) => (
                      <motion.div
                        key={chk.title}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: idx * 0.2 }}
                        className="rounded-[10px] border border-success-border bg-success-tint/40 p-2.5 flex items-start gap-2.5"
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
                        ERP_WEBHOOK_PAYLOAD.json
                      </span>
                      <span className="text-[10px] font-mono text-code-string">READY</span>
                    </div>
                    <pre className="text-[11px] font-mono leading-relaxed overflow-x-auto">
                      <code>{`{
  "type": "Tax Invoice",
  "invoiceNo": "ST/26-27/0418",
  "gstin": "23AAKCS4821F1Z5",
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
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="w-full max-w-2xl space-y-4"
                >
                  <div className="rounded-[18px] bg-surface border border-border-strong p-5 shadow-[var(--sd-shadow-paper)] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          Sharma_Traders_INV-2026-0418.pdf
                        </p>
                        <p className="text-xs text-muted">
                          Sharma Traders Pvt Ltd · ₹1,24,500
                        </p>
                      </div>
                      <motion.div
                        initial={{ scale: 0.9 }}
                        animate={{ scale: [1, 1.06, 1] }}
                        transition={{ duration: 0.45, delay: 0.4 }}
                      >
                        <Badge tone="success">Approved &amp; Synced</Badge>
                      </motion.div>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      {[
                        { tag: "Uploaded", who: "AP Desk", time: "0.0s", delay: 0.1 },
                        { tag: "Processed", who: "Sentient OCR Engine", time: "3.1s", delay: 0.25 },
                        { tag: "Approved", who: "Finance Lead · ERP Synced", time: "4.0s", delay: 0.45 },
                      ].map((ev) => (
                        <motion.div
                          key={ev.tag}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.3, delay: ev.delay }}
                          className="flex items-center justify-between rounded-[10px] border border-border bg-surface-subtle/70 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="h-5 w-5 rounded-full bg-success text-white flex items-center justify-center">
                              <Check className="h-3 w-3" />
                            </span>
                            <span className="font-semibold text-ink">{ev.tag}</span>
                            <span className="text-muted">· {ev.who}</span>
                          </div>
                          <span className="font-mono text-muted-light">{ev.time}</span>
                        </motion.div>
                      ))}
                    </div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: 0.7 }}
                      className="rounded-[12px] bg-success-tint border border-success-border px-4 py-2.5 flex items-center justify-between text-xs text-success-ink font-medium"
                    >
                      <span>Voucher queued to Tally / SAP ERP</span>
                      <span className="font-mono font-semibold">~12 min manual work saved</span>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Video-Like Timeline Scrubber & Scene Chapters */}
          <div className="border-t border-border bg-surface px-4 sm:px-6 py-4 space-y-3">
            {/* Continuous Progress Scrubber */}
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] font-semibold text-ink tabular-nums w-24 shrink-0">
                {formatSec(totalElapsed)} / 00:18
              </span>
              <div className="relative flex-1 h-2 rounded-full bg-surface-hover overflow-hidden">
                <div
                  style={{ width: `${globalProgressPct}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-accent via-cyan to-success transition-[width] duration-75"
                />
              </div>
              <span className="hidden sm:inline text-xs text-muted truncate max-w-[260px]">
                {activeScene.caption}
              </span>
            </div>

            {/* Clickable Scene Chapter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {SCENES.map((s, idx) => {
                const isActive = idx === sceneIdx;
                const isPast = idx < sceneIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => jumpToScene(idx)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer",
                      isActive
                        ? "border-accent-tint-border bg-accent-tint text-accent-hover shadow-xs"
                        : isPast
                        ? "border-success-border bg-success-tint/40 text-success-ink"
                        : "border-border bg-surface-subtle text-muted hover:text-ink hover:border-border-strong"
                    )}
                  >
                    <span className="font-mono text-[10px]">{s.num}</span>
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
