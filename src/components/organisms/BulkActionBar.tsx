"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCheck, Download, X } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { IconButton } from "@/components/atoms/IconButton";

export interface BulkActionBarProps {
  selectedCount: number;
  onBulkApprove: () => void;
  onBulkExport: () => void;
  onClear: () => void;
}

export function BulkActionBar({
  selectedCount,
  onBulkApprove,
  onBulkExport,
  onClear,
}: BulkActionBarProps) {
  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center gap-3 rounded-full border border-border-strong bg-surface/95 backdrop-blur-md px-4 py-2 shadow-[var(--sd-shadow-float)]"
        >
          <span className="text-xs font-semibold text-ink px-2 tabular-nums">
            {selectedCount} selected
          </span>
          <Button
            variant="primary"
            size="sm"
            onClick={onBulkApprove}
            leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
          >
            Approve Selected
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onBulkExport}
            leftIcon={<Download className="h-3.5 w-3.5" />}
          >
            Export CSV
          </Button>
          <IconButton aria-label="Clear selection" size="sm" onClick={onClear}>
            <X className="h-3.5 w-3.5" />
          </IconButton>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
