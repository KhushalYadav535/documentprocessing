import React from "react";
import { cn } from "@/lib/utils";

export interface DividerProps {
  className?: string;
  orientation?: "horizontal" | "vertical";
}

export function Divider({ className, orientation = "horizontal" }: DividerProps) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cn(
        orientation === "horizontal" ? "h-px w-full bg-border" : "w-px h-full bg-border",
        className
      )}
    />
  );
}
