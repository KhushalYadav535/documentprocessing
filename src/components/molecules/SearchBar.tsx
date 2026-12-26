"use client";

import React from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/atoms/Input";
import { Kbd } from "@/components/atoms/Kbd";
import { IconButton } from "@/components/atoms/IconButton";
import { cn } from "@/lib/utils";

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  showShortcut?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  className?: string;
  autoFocus?: boolean;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "Search documents, GSTIN, vendor, amounts...",
  showShortcut = true,
  inputRef,
  className,
  autoFocus,
}: SearchBarProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && onSubmit) {
      e.preventDefault();
      onSubmit(value);
    }
  };

  return (
    <div className={cn("relative w-full", className)}>
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={placeholder}
        leftSlot={<Search className="h-4 w-4 text-muted" />}
        rightSlot={
          value ? (
            <IconButton
              aria-label="Clear search"
              size="sm"
              onClick={() => onChange("")}
              className="h-6 w-6"
            >
              <X className="h-3.5 w-3.5" />
            </IconButton>
          ) : showShortcut ? (
            <Kbd>/</Kbd>
          ) : undefined
        }
      />
    </div>
  );
}
