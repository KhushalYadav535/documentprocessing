"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, X, CheckCircle2 } from "lucide-react";
import { BrandMark } from "@/components/atoms/BrandMark";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { IconButton } from "@/components/atoms/IconButton";
import { useDemoStore } from "@/context/DemoStoreContext";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Solutions", href: "#solutions" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Use cases", href: "#use-cases" },
  { label: "FAQ", href: "#faq" },
];

export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [talkOpen, setTalkOpen] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactVolume, setContactVolume] = useState("10,000 – 50,000 docs / month");
  const { pushToast } = useDemoStore();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTalkOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, []);

  const handleTalkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTalkOpen(false);
    setContactName("");
    setContactEmail("");
    pushToast({
      title: "Walkthrough request logged (Demo)",
      description: "Our solution architects typically respond within 4 business hours.",
      variant: "success",
    });
  };

  return (
    <>
      <header
        className={cn(
          "fixed top-0 inset-x-0 z-40 transition-all duration-300",
          scrolled
            ? "bg-surface/85 backdrop-blur-lg border-b border-border shadow-[0_4px_20px_-10px_rgba(16,24,40,0.1)]"
            : "bg-transparent border-b border-transparent"
        )}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <span className="h-9 w-9 rounded-[10px] bg-ink text-white flex items-center justify-center shrink-0 transition-colors group-hover:bg-accent">
              <BrandMark className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight flex items-center gap-2.5">
              <span className="text-sm sm:text-base font-semibold tracking-tight text-ink">
                Sentient Digital
              </span>
              <span className="hidden sm:inline-block text-[11px] font-mono uppercase tracking-[0.14em] text-muted border-l border-border pl-2.5">
                Doc Automation
              </span>
            </div>
          </Link>

          <nav aria-label="Landing Navigation" className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-ink-secondary hover:text-ink transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <Button variant="ghost" size="sm" onClick={() => setTalkOpen(true)}>
              Talk to SD
            </Button>
            <Link href="/dashboard">
              <Button
                variant="primary"
                size="sm"
                magnetic
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Launch Live Demo
              </Button>
            </Link>
          </div>

          <IconButton
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </IconButton>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-b border-border bg-surface px-4 pb-5 pt-2 space-y-3 overflow-hidden"
            >
              <div className="flex flex-col space-y-2">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[10px] px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-border">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMobileOpen(false);
                    setTalkOpen(true);
                  }}
                >
                  Talk to SD
                </Button>
                <Link href="/dashboard" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" size="sm" className="w-full">
                    Launch Demo
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Talk to Sentient Digital Modal */}
      <AnimatePresence>
        {talkOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="talk-sd-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 backdrop-blur-xs p-4"
            onClick={() => setTalkOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[var(--sd-radius-card)] bg-surface border border-border p-6 shadow-[var(--sd-shadow-float)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-accent">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Enterprise Pilot
                  </span>
                  <h3 id="talk-sd-title" className="mt-1 text-lg font-semibold text-ink">
                    Schedule a Sentient Digital walkthrough
                  </h3>
                </div>
                <IconButton
                  aria-label="Close modal"
                  size="sm"
                  onClick={() => setTalkOpen(false)}
                >
                  <X className="h-4 w-4" />
                </IconButton>
              </div>

              <p className="mt-1.5 text-xs text-muted">
                This interactive demo simulates submitting an enterprise pilot request locally without external calls.
              </p>

              <form onSubmit={handleTalkSubmit} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="sd-lead-name" className="text-xs font-medium text-ink">
                    Full Name &amp; Company
                  </label>
                  <Input
                    id="sd-lead-name"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Ananya Deshmukh · FinBridge NBFC"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sd-lead-email" className="text-xs font-medium text-ink">
                    Work Email
                  </label>
                  <Input
                    id="sd-lead-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="ananya@finbridge.in"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sd-lead-vol" className="text-xs font-medium text-ink">
                    Monthly Document Volume
                  </label>
                  <Input
                    id="sd-lead-vol"
                    value={contactVolume}
                    onChange={(e) => setContactVolume(e.target.value)}
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setTalkOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm">
                    Request Pilot Call
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
