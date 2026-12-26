"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useDemoStore } from "@/context/DemoStoreContext";
import { Sidebar } from "@/components/organisms/Sidebar";
import { TopBar } from "@/components/organisms/TopBar";
import { Skeleton } from "@/components/atoms/Skeleton";

export interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const { isHydrated } = useDemoStore();
  const [collapsed, setCollapsed] = useState(false);

  // Global "/" shortcut focuses search or opens /search (PRD §5.7)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      const localSearch = document.querySelector<HTMLInputElement>(
        'input[placeholder*="Search"], input[placeholder*="Filter"]'
      );
      if (localSearch) {
        localSearch.focus();
      } else {
        router.push("/search");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-24 md:pb-10">
          {!isHydrated ? (
            <div className="space-y-6">
              <Skeleton className="h-14 w-72" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
              </div>
              <Skeleton className="h-72" />
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          )}
        </main>

        <footer className="border-t border-border bg-surface/70 px-4 sm:px-8 py-4 text-xs text-muted pb-20 md:pb-4">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>Demo environment — sample data, no real documents are processed.</span>
            <span className="font-mono text-[11px] text-muted-light">
              Sentient Digital · Document &amp; Data Automation
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
