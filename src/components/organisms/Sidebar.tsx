"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  FileStack,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  UploadCloud,
  ArrowUpRight,
} from "lucide-react";
import { BrandMark } from "@/components/atoms/BrandMark";
import { useDemoStore } from "@/context/DemoStoreContext";
import { cn } from "@/lib/utils";
import { IconButton } from "@/components/atoms/IconButton";

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "Upload & Extract", icon: UploadCloud },
  { href: "/documents", label: "Documents", icon: FileStack },
  { href: "/search", label: "Smart Search", icon: Search },
  { href: "/settings", label: "Demo Settings", icon: Settings },
];

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const { documents, settings } = useDemoStore();
  const reviewCount = documents.filter((d) => d.status === "Needs Review").length;

  return (
    <>
      {/* Desktop / Tablet Sidebar */}
      <aside
        aria-label="Primary Sidebar Navigation"
        style={{ width: collapsed ? 76 : 260 }}
        className="hidden md:flex flex-col shrink-0 bg-surface border-r border-border transition-[width] duration-250 ease-out sticky top-0 h-screen select-none z-30"
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-border">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
            <span className="h-9 w-9 rounded-[10px] bg-ink text-white flex items-center justify-center shrink-0 transition-colors group-hover:bg-accent">
              <BrandMark className="h-4.5 w-4.5" />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate leading-tight">
                  {settings.companyName || "Sentient Digital"}
                </p>
                <p className="text-[11px] font-mono text-muted truncate">Doc Automation</p>
              </div>
            )}
          </Link>

          <IconButton
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            size="sm"
            onClick={onToggleCollapse}
            className="shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </IconButton>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "text-accent-hover"
                    : "text-ink-secondary hover:text-ink hover:bg-surface-subtle",
                  collapsed && "justify-center px-0"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sd-sidebar-active"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-[12px] bg-accent-tint border border-accent-tint-border"
                  />
                )}
                <Icon className="relative z-10 h-4.5 w-4.5 shrink-0" />
                {!collapsed && (
                  <span className="relative z-10 flex-1 truncate">{item.label}</span>
                )}
                {!collapsed && item.href === "/documents" && reviewCount > 0 && (
                  <span className="relative z-10 rounded-full bg-warning-tint border border-warning-border px-2 py-0.5 text-[11px] font-mono font-semibold text-warning-ink tabular-nums">
                    {reviewCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Landing Switcher */}
        <div className="p-3 border-t border-border space-y-2">
          <Link
            href="/"
            title={collapsed ? "View Landing Showcase" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-[12px] border border-border bg-surface-subtle px-3 py-2.5 text-xs font-medium text-ink-secondary hover:text-ink hover:border-border-strong transition-colors",
              collapsed && "justify-center px-0"
            )}
          >
            <ArrowUpRight className="h-4 w-4 shrink-0 text-accent" />
            {!collapsed && <span className="truncate">Overview Landing Page</span>}
          </Link>
          {!collapsed && (
            <p className="px-2 text-[11px] text-muted-light leading-snug">
              Local browser sandbox · Zero data leaves your device.
            </p>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Tab Navigation (<768px) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border px-2 py-1.5 flex items-center justify-around"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-[10px] px-2.5 py-1.5 text-[10px] font-medium transition-colors",
                active ? "text-accent bg-accent-tint" : "text-muted hover:text-ink"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
