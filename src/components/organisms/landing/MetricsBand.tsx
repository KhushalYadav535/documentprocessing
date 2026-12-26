"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useInView } from "framer-motion";

const MANIFESTO_WORDS =
  "Every invoice, challan, and KYC packet holds trapped operational velocity — Sentient converts messy Indian business paperwork into verified ERP records in 3.2 seconds.".split(
    " "
  );

function AnimatedCounter({
  target,
  decimals = 0,
  suffix = "",
  prefix = "",
}: {
  target: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let rafId = 0;
    const duration = 900;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, target]);

  const formatted =
    decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString("en-IN");

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

const METRICS = [
  { label: "Documents Processed", target: 140000, suffix: "+", desc: "Invoices, KYC & POs across pilots" },
  { label: "Extraction Accuracy", target: 98.2, decimals: 1, suffix: "%", desc: "Field-level verified precision" },
  { label: "Hours Saved Monthly", target: 24800, suffix: " hrs", desc: "Eliminated manual data keying" },
  { label: "Cost Reduction / Doc", target: 78, suffix: "%", desc: "Compared to BPO manual entry" },
];

export function MetricsBand() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray<HTMLElement>(".sd-manifesto-word");
      if (words.length === 0) return;

      gsap.fromTo(
        words,
        { opacity: 0.22 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            end: "center 45%",
            scrub: 0.5,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="py-24 sm:py-32 bg-surface border-y border-border"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-16">
        {/* Awwwards Manifesto Kinetic Scroll-to-Reveal Typography */}
        <div className="max-w-4xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-accent mb-5">
            WHY SENTIENT AUTOMATION
          </p>
          <p className="text-2xl sm:text-4xl lg:text-[42px] leading-[1.22] tracking-tight font-medium text-ink">
            {MANIFESTO_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="sd-manifesto-word inline-block mr-[0.26em] transition-opacity"
              >
                {word}
              </span>
            ))}
          </p>
        </div>

        {/* 4 Animated Odometer Metrics — Editorial Hairline Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-border pt-10 gap-8 lg:gap-0">
          {METRICS.map((m, idx) => (
            <div
              key={m.label}
              className={
                idx > 0
                  ? "lg:border-l lg:border-border lg:pl-8 pr-4"
                  : "pr-4"
              }
            >
              <p className="text-[11px] font-mono font-medium uppercase tracking-[0.14em] text-muted">
                {m.label}
              </p>
              <p className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
                <AnimatedCounter
                  target={m.target}
                  decimals={m.decimals ?? 0}
                  suffix={m.suffix}
                />
              </p>
              <p className="mt-2 text-xs text-muted">{m.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
