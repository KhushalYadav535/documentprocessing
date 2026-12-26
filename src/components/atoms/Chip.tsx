"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ChipProps {
  label: string;
  active?: boolean;
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function Chip({ label, active = false, icon, onClick, className }: ChipProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
        active
          ? "bg-accent-tint text-accent-hover border-accent-tint-border shadow-[0_1px_2px_rgba(79,70,229,0.12)]"
          : "bg-surface text-ink-secondary border-border hover:border-border-strong hover:bg-surface-subtle",
        className
      )}
    >
      {icon && <span className="inline-flex items-center">{icon}</span>}
      {label}
    </motion.button>
  );
}
