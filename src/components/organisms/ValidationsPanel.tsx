import React from "react";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { ValidationCheck } from "@/lib/types";
import { ValidationRow } from "@/components/molecules/ValidationRow";
import { Badge } from "@/components/atoms/Badge";

export interface ValidationsPanelProps {
  checks: ValidationCheck[];
}

export function ValidationsPanel({ checks }: ValidationsPanelProps) {
  const passedCount = checks.filter((c) => c.passed).length;
  const allPassed = passedCount === checks.length;

  return (
    <div className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-5 shadow-[var(--sd-shadow-card)] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {allPassed ? (
            <ShieldCheck className="h-5 w-5 text-success" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-danger" />
          )}
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Automated Rule Validations
            </h3>
            <p className="text-xs text-muted">
              GSTIN, PAN, arithmetic &amp; duplicate guard checks
            </p>
          </div>
        </div>
        <Badge tone={allPassed ? "success" : "warning"}>
          {passedCount}/{checks.length} Passed
        </Badge>
      </div>

      <div className="space-y-2.5">
        {checks.map((c) => (
          <ValidationRow key={c.id} check={c} />
        ))}
      </div>
    </div>
  );
}
