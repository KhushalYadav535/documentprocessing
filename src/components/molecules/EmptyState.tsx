import React from "react";
import { Button } from "@/components/atoms/Button";

export interface EmptyStateProps {
  title: string;
  description: string;
  ctaLabel?: string;
  onCtaClick?: () => void;
}

export function EmptyState({
  title,
  description,
  ctaLabel,
  onCtaClick,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-[var(--sd-radius-card)] border border-dashed border-border-strong bg-surface p-10">
      <svg
        width="88"
        height="72"
        viewBox="0 0 88 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-4"
      >
        <rect
          x="14"
          y="8"
          width="48"
          height="56"
          rx="10"
          fill="var(--sd-surface-subtle)"
          stroke="var(--sd-border-strong)"
          strokeWidth="1.5"
        />
        <rect
          x="24"
          y="18"
          width="28"
          height="5"
          rx="2.5"
          fill="var(--sd-accent-tint)"
        />
        <rect
          x="24"
          y="29"
          width="22"
          height="4"
          rx="2"
          fill="var(--sd-border-strong)"
        />
        <rect
          x="24"
          y="38"
          width="18"
          height="4"
          rx="2"
          fill="var(--sd-border)"
        />
        <circle
          cx="62"
          cy="48"
          r="15"
          fill="var(--sd-accent-tint)"
          stroke="var(--sd-accent)"
          strokeWidth="1.5"
        />
        <path
          d="M57 48H67M62 43V53"
          stroke="var(--sd-accent)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 text-sm text-muted max-w-md">{description}</p>
      {ctaLabel && onCtaClick && (
        <div className="mt-5">
          <Button variant="primary" size="md" onClick={onCtaClick}>
            {ctaLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
