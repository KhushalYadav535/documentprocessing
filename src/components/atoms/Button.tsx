"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useSpring, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  magnetic?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-hover shadow-[0_1px_2px_rgba(16,24,40,0.08),0_6px_16px_-6px_rgba(79,70,229,0.55)] border border-transparent",
  secondary:
    "bg-surface text-ink hover:bg-surface-hover border border-border-strong shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
  ghost:
    "bg-transparent text-ink-secondary hover:bg-surface-hover hover:text-ink border border-transparent",
  danger:
    "bg-danger-tint text-danger-ink hover:bg-danger hover:text-white border border-danger-border",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-[10px]",
  md: "h-10 px-4 text-sm gap-2 rounded-[12px]",
  lg: "h-12 px-6 text-sm gap-2.5 rounded-[14px]",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  magnetic = false,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  onMouseMove,
  onMouseLeave,
  ...props
}: ButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 300, damping: 20 });
  const sy = useSpring(my, { stiffness: 300, damping: 20 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (magnetic && ref.current && !disabled) {
      const rect = ref.current.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
      mx.set(dx);
      my.set(dy);
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (magnetic) {
      mx.set(0);
      my.set(0);
    }
    onMouseLeave?.(e);
  };

  return (
    <motion.button
      ref={ref}
      whileTap={disabled || loading ? undefined : { scale: 0.98 }}
      style={magnetic ? { x: sx, y: sy } : undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      disabled={disabled || loading}
      className={cn(
        "group relative inline-flex items-center justify-center font-medium transition-colors duration-200 select-none overflow-hidden cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {variant === "primary" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        />
      )}
      {loading ? (
        <Spinner size="sm" className={variant === "primary" ? "text-white" : "text-accent"} />
      ) : (
        leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
      {!loading && rightIcon && (
        <span className="relative z-10 shrink-0 inline-flex items-center transition-transform duration-200 group-hover:translate-x-0.5">
          {rightIcon}
        </span>
      )}
    </motion.button>
  );
}
