import React from "react";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  className?: string;
}

/**
 * Architectural geometric monogram for Sentient Digital (folded sheet + precision aperture).
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("h-5 w-5", className)}
    >
      <path
        d="M5 3.5H14.5L19.5 8.5V20.5H5V3.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 3.5V8.5H19.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 13H15.5M8.5 16.5H13"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
