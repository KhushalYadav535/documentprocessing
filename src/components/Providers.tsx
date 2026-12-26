"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { DemoStoreProvider } from "@/context/DemoStoreContext";
import { GlobalToasts } from "@/components/GlobalToasts";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <DemoStoreProvider>
        {children}
        <GlobalToasts />
      </DemoStoreProvider>
    </MotionConfig>
  );
}
