"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ConfidenceBarProps {
  confidence: number;
  threshold?: number;
  showLabel?: boolean;
  className?: string;
}

export function ConfidenceBar({
  confidence,
  threshold = 85,
  showLabel = true,
  className,
}: ConfidenceBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(confidence)));
  const isStrong = clamped >= threshold;
  const isWarn = clamped >= 75 && clamped < threshold;

  const fillClass = isStrong
    ? "bg-gradient-to-r from-accent to-cyan"
    : isWarn
    ? "bg-warning"
    : "bg-danger";

  const textClass = isStrong
    ? "text-ink"
    : isWarn
    ? "text-warning-ink"
    : "text-danger-ink";

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex-1 h-1.5 min-w-[56px] rounded-full bg-surface-hover overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className={cn("h-full rounded-full", fillClass)}
        />
      </div>
      {showLabel && (
        <span className={cn("text-xs font-mono font-medium tabular-nums w-9 text-right", textClass)}>
          {clamped}%
        </span>
      )}
    </div>
  );
}
