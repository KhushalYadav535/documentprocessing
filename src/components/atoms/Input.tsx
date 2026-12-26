"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, leftSlot, rightSlot, hasError, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        {leftSlot && (
          <span className="pointer-events-none absolute left-3.5 text-muted inline-flex items-center">
            {leftSlot}
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            "w-full h-10 bg-surface text-ink text-sm placeholder:text-muted-light rounded-[12px] border transition-colors",
            hasError
              ? "border-danger focus:border-danger"
              : "border-border-strong hover:border-muted-light focus:border-accent",
            leftSlot ? "pl-10" : "pl-3.5",
            rightSlot ? "pr-10" : "pr-3.5",
            "disabled:bg-surface-subtle disabled:text-muted disabled:cursor-not-allowed",
            className
          )}
          {...props}
        />
        {rightSlot && (
          <span className="absolute right-3 inline-flex items-center">{rightSlot}</span>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
