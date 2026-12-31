"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DocumentRecord } from "@/lib/types";
import { ChartCard } from "@/components/molecules/ChartCard";
import { cn } from "@/lib/utils";

export interface VolumeChartProps {
  documents: DocumentRecord[];
}

interface DayBucket {
  label: string;
  count: number;
  approved: number;
}

function toLocalDateKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function VolumeChart({ documents }: VolumeChartProps) {
  const [range, setRange] = useState<7 | 30>(7);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const buckets = useMemo<DayBucket[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result: DayBucket[] = [];

    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dayKey = toLocalDateKey(d);

      const liveDocs = documents.filter(
        (doc) => toLocalDateKey(doc.uploadedAt) === dayKey
      );

      const count = liveDocs.length;
      const approved = liveDocs.filter((x) => x.status === "Approved").length;

      const label = d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });

      result.push({ label, count, approved });
    }
    return result;
  }, [documents, range]);

  const maxCount = Math.max(4, ...buckets.map((b) => b.count)) + 1;
  const windowTotal = buckets.reduce((sum, b) => sum + b.count, 0);
  const width = 620;
  const height = 220;
  const padX = 28;
  const padY = 22;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = buckets.map((b, i) => {
    const x =
      buckets.length === 1
        ? padX + innerW / 2
        : padX + (i / (buckets.length - 1)) * innerW;
    const y = padY + innerH - (b.count / maxCount) * innerH;
    return { x, y, ...b };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : "";

  const activeIdx =
    hoveredIdx !== null
      ? hoveredIdx
      : selectedIdx !== null && selectedIdx < points.length
      ? selectedIdx
      : points.length - 1;
  const activePoint = points[activeIdx];

  return (
    <ChartCard
      title="Processing Volume"
      subtitle={`Daily processed documents (${windowTotal} in ${range}d window)`}
      actionSlot={
        <div className="inline-flex rounded-[10px] border border-border bg-surface-subtle p-0.5">
          {([7, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => {
                setRange(days);
                setHoveredIdx(null);
                setSelectedIdx(null);
              }}
              className={cn(
                "relative px-3 py-1 text-xs font-medium rounded-[8px] transition-colors cursor-pointer",
                range === days ? "text-ink" : "text-muted hover:text-ink"
              )}
            >
              {range === days && (
                <motion.span
                  layoutId="sd-volume-range"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-[8px] bg-surface shadow-xs border border-border"
                />
              )}
              <span className="relative z-10">{days} Days</span>
            </button>
          ))}
        </div>
      }
    >
      <div className="relative">
        <div className="flex items-center justify-between text-xs text-muted mb-3">
          <span>
            Selected:{" "}
            <strong className="text-ink font-medium">{activePoint?.label}</strong>
          </span>
          <span className="font-mono tabular-nums text-ink font-semibold">
            {activePoint?.count} {activePoint?.count === 1 ? "doc" : "docs"} · {activePoint?.approved} approved
          </span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 overflow-visible"
          role="img"
          aria-label="Document processing volume chart"
        >
          <defs>
            <linearGradient id="sdVolumeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--sd-accent)" stopOpacity="0.24" />
              <stop offset="70%" stopColor="var(--sd-cyan)" stopOpacity="0.07" />
              <stop offset="100%" stopColor="var(--sd-cyan)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="sdVolumeStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--sd-accent)" />
              <stop offset="100%" stopColor="var(--sd-cyan)" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padY + innerH * (1 - ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="var(--sd-border)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padX - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--sd-muted-light)"
                  className="font-mono"
                >
                  {Math.round(maxCount * ratio)}
                </text>
              </g>
            );
          })}

          {/* Area & Line */}
          {areaPath && <path d={areaPath} fill="url(#sdVolumeFill)" />}
          {linePath && (
            <motion.path
              key={range}
              initial={{ pathLength: 0.2, opacity: 0.5 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              d={linePath}
              fill="none"
              stroke="url(#sdVolumeStroke)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Interactive Points & Columns */}
          {points.map((pt, idx) => {
            const isActive = idx === activeIdx;
            const showLabel =
              range === 7 || idx === 0 || idx === points.length - 1 || idx % 5 === 0;
            return (
              <g
                key={pt.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setSelectedIdx(idx)}
                className="cursor-pointer"
              >
                <rect
                  x={pt.x - innerW / buckets.length / 2}
                  y={padY}
                  width={Math.max(12, innerW / buckets.length)}
                  height={innerH}
                  fill="transparent"
                />
                {isActive && (
                  <line
                    x1={pt.x}
                    x2={pt.x}
                    y1={pt.y}
                    y2={padY + innerH}
                    stroke="var(--sd-accent-tint-border)"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5 : range === 7 ? 3.5 : 2}
                  fill={isActive ? "var(--sd-accent)" : "var(--sd-surface)"}
                  stroke="var(--sd-accent)"
                  strokeWidth="2"
                />
                {showLabel && (
                  <text
                    x={pt.x}
                    y={height - 2}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--sd-muted)"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </ChartCard>
  );
}
