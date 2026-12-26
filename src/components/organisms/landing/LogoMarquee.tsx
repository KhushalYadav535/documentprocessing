import React from "react";

const INDUSTRIES = [
  "Banking & Treasury",
  "NBFC Credit & Lending",
  "Freight & Cold-Chain Logistics",
  "Healthcare & Diagnostics",
  "Precision Manufacturing",
  "Government & Citizen Services",
  "GST & Chartered Accounting",
  "Enterprise Procurement",
];

export function LogoMarquee() {
  const repeated = [...INDUSTRIES, ...INDUSTRIES];

  return (
    <section
      aria-label="Industries served"
      className="border-y border-border bg-surface py-6 overflow-hidden"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 mb-4 flex items-center justify-between gap-4">
        <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-muted">
          Built for compliance-first teams across India
        </p>
        <span className="hidden sm:inline text-[11px] font-mono text-muted-light">
          HOVER TO PAUSE
        </span>
      </div>

      <div className="sd-marquee-group relative overflow-hidden">
        <div className="sd-marquee-track items-center gap-4">
          {repeated.map((label, idx) => (
            <div
              key={`${label}-${idx}`}
              className="inline-flex items-center gap-3 rounded-full border border-border bg-surface-subtle px-5 py-2.5 text-sm font-medium text-ink-secondary whitespace-nowrap mx-1.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-accent/70" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
