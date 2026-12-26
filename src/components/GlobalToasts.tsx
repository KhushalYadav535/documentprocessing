"use client";

import React from "react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { ToastViewport } from "@/components/molecules/Toast";

export function GlobalToasts() {
  const { toasts, dismissToast } = useDemoStore();
  return <ToastViewport toasts={toasts} onDismiss={dismissToast} />;
}
