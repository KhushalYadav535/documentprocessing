import React from "react";
import { cn } from "@/lib/utils";

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  actionSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  actionSlot,
  children,
  className,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 sm:p-6 shadow-[var(--sd-shadow-card)]",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {actionSlot && <div className="shrink-0">{actionSlot}</div>}
      </div>
      {children}
    </section>
  );
}
