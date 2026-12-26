"use client";

import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
}

export function Select({ options, className, ...props }: SelectProps) {
  return (
    <div className="relative inline-flex items-center">
      <select
        className={cn(
          "h-10 appearance-none bg-surface text-ink text-sm font-medium rounded-[12px] border border-border-strong pl-3.5 pr-9 cursor-pointer transition-colors hover:border-muted-light focus:border-accent",
          className
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-muted" />
    </div>
  );
}
