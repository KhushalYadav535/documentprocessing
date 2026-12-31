"use client";

import React, { useMemo, useState } from "react";
import { DocumentRecord, DocumentType } from "@/lib/types";
import { ChartCard } from "@/components/molecules/ChartCard";

export interface TypeDonutProps {
  documents: DocumentRecord[];
}

const TYPE_COLOR_VARS: Record<DocumentType, string> = {
  "Tax Invoice": "var(--sd-accent)",
  "Purchase Order": "var(--sd-cyan)",
  "KYC / ID": "var(--sd-success)",
  "Bank Statement": "var(--sd-ink-secondary)",
  "Utility Bill": "var(--sd-warning)",
  "Delivery Challan": "var(--sd-accent-hover)",
  "Form / Application": "var(--sd-muted-light)",
  "Contract / Legal": "var(--sd-ink)",
  "Resume / CV": "var(--sd-cyan-hover)",
  "Medical Report": "var(--sd-success-ink)",
  "Custom Schema": "var(--sd-accent)",
};

export function TypeDonut({ documents }: TypeDonutProps) {
  const [hoveredType, setHoveredType] = useState<DocumentType | null>(null);

  const slices = useMemo(() => {
    const counts = new Map<DocumentType, number>();
    for (const doc of documents) {
      counts.set(doc.type, (counts.get(doc.type) ?? 0) + 1);
    }
    const total = Math.max(1, documents.length);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

    const items: {
      type: DocumentType;
      count: number;
      pct: number;
      dashArray: string;
      dashOffset: number;
      color: string;
    }[] = [];

    let offset = 0;
    for (const [type, count] of sorted) {
      const pct = count / total;
      const length = pct * circumference;
      items.push({
        type,
        count,
        pct: Math.round(pct * 100),
        dashArray: `${Math.max(0, length - 3)} ${circumference}`,
        dashOffset: -offset,
        color: TYPE_COLOR_VARS[type],
      });
      offset += length;
    }
    return items;
  }, [documents]);

  const activeSlice = slices.find((s) => s.type === hoveredType);

  return (
    <ChartCard title="Document Mix" subtitle="Distribution across automated pipelines">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative h-40 w-40 shrink-0">
          <svg
            viewBox="0 0 144 144"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label="Document type breakdown donut chart"
          >
            <circle
              cx="72"
              cy="72"
              r="56"
              fill="none"
              stroke="var(--sd-border)"
              strokeWidth="16"
            />
            {slices.map((s) => (
              <circle
                key={s.type}
                cx="72"
                cy="72"
                r="56"
                fill="none"
                stroke={s.color}
                strokeWidth={hoveredType === s.type ? 20 : 16}
                strokeDasharray={s.dashArray}
                strokeDashoffset={s.dashOffset}
                strokeLinecap="round"
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredType(s.type)}
                onMouseLeave={() => setHoveredType(null)}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-semibold text-ink tabular-nums">
              {activeSlice ? activeSlice.count : documents.length}
            </span>
            <span className="text-[11px] text-muted px-2 truncate max-w-[110px]">
              {activeSlice ? activeSlice.type : "Total Docs"}
            </span>
          </div>
        </div>

        <ul className="flex-1 w-full space-y-2">
          {slices.map((s) => (
            <li
              key={s.type}
              onMouseEnter={() => setHoveredType(s.type)}
              onMouseLeave={() => setHoveredType(null)}
              className="flex items-center justify-between gap-2 text-xs rounded-[8px] px-2 py-1 hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-ink-secondary font-medium truncate">
                  {s.type}
                </span>
              </span>
              <span className="font-mono text-muted tabular-nums shrink-0">
                {s.count} ({s.pct}%)
              </span>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
}
