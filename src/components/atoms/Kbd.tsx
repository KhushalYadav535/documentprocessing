import React from "react";
import { cn } from "@/lib/utils";

export interface KbdProps {
  children: React.ReactNode;
  className?: string;
}

export function Kbd({ children, className }: KbdProps) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center rounded-[6px] border border-border-strong bg-surface-subtle px-1.5 py-0.5 text-[11px] font-mono font-medium text-muted shadow-[0_1px_0_var(--sd-border)]",
        className
      )}
    >
      {children}
    </kbd>
  );
}
