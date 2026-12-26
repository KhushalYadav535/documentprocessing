import React from "react";
import { cn } from "@/lib/utils";

export interface AvatarProps {
  name: string;
  size?: "sm" | "md";
  className?: string;
}

export function Avatar({ name, size = "md", className }: AvatarProps) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <span
      aria-label={name}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold bg-accent-tint text-accent-hover border border-accent-tint-border shrink-0",
        size === "sm" ? "h-7 w-7 text-[11px]" : "h-9 w-9 text-xs",
        className
      )}
    >
      {initials || "SD"}
    </span>
  );
}
