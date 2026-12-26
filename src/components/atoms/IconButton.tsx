"use client";

import React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

export interface IconButtonProps extends HTMLMotionProps<"button"> {
  "aria-label": string;
  variant?: "ghost" | "secondary" | "primary" | "danger";
  size?: "sm" | "md";
}

const variants = {
  ghost: "bg-transparent text-muted hover:text-ink hover:bg-surface-hover border border-transparent",
  secondary: "bg-surface text-ink-secondary hover:bg-surface-hover border border-border",
  primary: "bg-accent text-white hover:bg-accent-hover border border-transparent",
  danger: "bg-transparent text-danger hover:bg-danger-tint border border-transparent",
};

const sizes = {
  sm: "h-8 w-8 rounded-[10px]",
  md: "h-9 w-9 rounded-[11px]",
};

export function IconButton({
  variant = "ghost",
  size = "md",
  className,
  children,
  disabled,
  ...props
}: IconButtonProps) {
  return (
    <motion.button
      type="button"
      whileTap={disabled ? undefined : { scale: 0.94 }}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}
