"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, UploadCloud } from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { BrandMark } from "@/components/atoms/BrandMark";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Kbd } from "@/components/atoms/Kbd";
import { Avatar } from "@/components/atoms/Avatar";

export function TopBar() {
  const router = useRouter();
  const { settings } = useDemoStore();

  return (
    <header className="sticky top-0 z-20 h-16 bg-surface/85 backdrop-blur-md border-b border-border px-4 sm:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <Link href="/" className="md:hidden flex items-center gap-2 shrink-0">
          <span className="h-8 w-8 rounded-[9px] bg-ink text-white flex items-center justify-center">
            <BrandMark className="h-4 w-4" />
          </span>
        </Link>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-semibold text-sm text-ink truncate">
            {settings.companyName || "Sentient Digital"}
          </span>
          <Badge tone="accent" className="hidden sm:inline-flex">
            Document &amp; Data Automation — Live Demo
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => router.push("/search")}
          className="hidden sm:inline-flex items-center gap-2.5 h-9 px-3 rounded-[11px] border border-border bg-surface-subtle text-xs text-muted hover:text-ink hover:border-border-strong transition-colors cursor-pointer"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Intelligent Search</span>
          <Kbd>/</Kbd>
        </button>

        <Link href="/upload">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<UploadCloud className="h-3.5 w-3.5" />}
          >
            <span className="hidden sm:inline">Upload Document</span>
            <span className="sm:hidden">Upload</span>
          </Button>
        </Link>

        <Avatar name={settings.companyName || "Sentient Digital"} size="sm" />
      </div>
    </header>
  );
}
