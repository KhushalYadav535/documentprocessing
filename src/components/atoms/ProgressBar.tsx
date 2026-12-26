"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ProgressBarProps {
  value: number; // 0 to 100
  shimmer?: boolean;
  height?: "sm" | "md";
  className?: string;
}

export function ProgressBar({
  value,
  shimmer = true,
  height = "md",
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "w-full rounded-full bg-surface-hover overflow-hidden border border-border",
        height === "sm" ? "h-1.5" : "h-2.5",
        className
      )}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "h-full rounded-full bg-gradient-to-r from-accent to-cyan relative",
          shimmer && "sd-shimmer"
        )}
      />
    </div>
  );
}
