"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from "lucide-react";
import { ToastMessage } from "@/lib/types";
import { IconButton } from "@/components/atoms/IconButton";
import { cn } from "@/lib/utils";

export interface ToastViewportProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const iconMap: Record<ToastMessage["variant"], React.ReactNode> = {
  success: <CheckCircle2 className="h-4.5 w-4.5 text-success shrink-0" />,
  info: <Info className="h-4.5 w-4.5 text-accent shrink-0" />,
  warning: <AlertTriangle className="h-4.5 w-4.5 text-warning shrink-0" />,
  danger: <AlertCircle className="h-4.5 w-4.5 text-danger shrink-0" />,
};

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-[16px] border border-border bg-surface p-3.5 shadow-[var(--sd-shadow-float)]"
            )}
          >
            <div className="mt-0.5">{iconMap[toast.variant]}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-muted leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <IconButton
              aria-label="Dismiss notification"
              size="sm"
              onClick={() => onDismiss(toast.id)}
              className="h-6 w-6 -mt-0.5 -mr-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </IconButton>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
