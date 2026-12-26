import React from "react";

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  italicWord?: string;
  subtitle?: string;
  actionSlot?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  italicWord,
  subtitle,
  actionSlot,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-accent mb-1.5">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[24px] leading-[30px] sm:text-[32px] sm:leading-[38px] font-semibold tracking-tight text-ink">
          {title}{" "}
          {italicWord && (
            <span className="font-serif italic font-normal text-accent">
              {italicWord}
            </span>
          )}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-sm text-muted max-w-2xl">{subtitle}</p>
        )}
      </div>

      {actionSlot && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actionSlot}</div>}
    </div>
  );
}
