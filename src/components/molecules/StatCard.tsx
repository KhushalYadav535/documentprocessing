"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Badge, BadgeTone } from "@/components/atoms/Badge";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  delta?: string;
  deltaTone?: BadgeTone;
  icon: React.ReactNode;
  sublabel?: string;
  index?: number;
}

export function StatCard({
  label,
  value,
  suffix = "",
  prefix = "",
  decimals = 0,
  delta,
  deltaTone = "success",
  icon,
  sublabel,
  index = 0,
}: StatCardProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);

  useEffect(() => {
    const startVal = prevValueRef.current;
    prevValueRef.current = value;
    if (startVal === value) {
      return;
    }

    let rafId = 0;
    const duration = 420;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(startVal + (value - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  const formatted =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : Math.round(displayValue).toLocaleString("en-IN");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className={cn(
        "rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 transition-shadow duration-200",
        "shadow-[var(--sd-shadow-card)] hover:shadow-[var(--sd-shadow-card-hover)]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-muted uppercase tracking-wider">
          {label}
        </span>
        <span className="h-9 w-9 rounded-[11px] bg-accent-tint text-accent flex items-center justify-center shrink-0 border border-accent-tint-border">
          {icon}
        </span>
      </div>

      <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
        <span className="text-[28px] leading-[34px] font-semibold tracking-tight text-ink tabular-nums">
          {prefix}
          {formatted}
          {suffix}
        </span>
        {delta && (
          <Badge tone={deltaTone} dot={false} className="text-[11px] px-2 py-0.5">
            {delta}
          </Badge>
        )}
      </div>

      {sublabel && <p className="mt-1.5 text-xs text-muted">{sublabel}</p>}
    </motion.div>
  );
}
