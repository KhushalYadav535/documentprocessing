import React from "react";
import { cn } from "@/lib/utils";
import { DocumentStatus } from "@/lib/types";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "cyan"
  | "success"
  | "warning"
  | "danger";

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-subtle text-ink-secondary border-border",
  accent: "bg-accent-tint text-accent-hover border-accent-tint-border",
  cyan: "bg-cyan-tint text-cyan-hover border-cyan-tint-border",
  success: "bg-success-tint text-success-ink border-success-border",
  warning: "bg-warning-tint text-warning-ink border-warning-border",
  danger: "bg-danger-tint text-danger-ink border-danger-border",
};

const dotClasses: Record<BadgeTone, string> = {
  neutral: "bg-muted",
  accent: "bg-accent",
  cyan: "bg-cyan",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function statusToBadgeTone(status: DocumentStatus): BadgeTone {
  switch (status) {
    case "Approved":
      return "success";
    case "Processed":
      return "accent";
    case "Needs Review":
      return "warning";
    case "Rejected":
      return "danger";
  }
}

export function Badge({ children, tone = "neutral", dot = true, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClasses[tone])} />}
      {children}
    </span>
  );
}
