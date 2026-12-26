"use client";

import React, { useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { DemoSettings } from "@/lib/types";
import { Input } from "@/components/atoms/Input";
import { Toggle } from "@/components/atoms/Toggle";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";

function SettingsFormFields({
  initialSettings,
  onSave,
}: {
  initialSettings: DemoSettings;
  onSave: (partial: Partial<DemoSettings>) => void;
}) {
  const [companyName, setCompanyName] = useState(initialSettings.companyName);
  const [threshold, setThreshold] = useState(initialSettings.confidenceThreshold);
  const [autoApprove, setAutoApprove] = useState(initialSettings.autoApproveAboveThreshold);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      companyName: companyName.trim() || "Sentient Digital",
      confidenceThreshold: threshold,
      autoApproveAboveThreshold: autoApprove,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[var(--sd-radius-card)] bg-surface border border-border p-6 shadow-[var(--sd-shadow-card)] space-y-6"
    >
      <div>
        <h2 className="text-base font-semibold text-ink">Workspace &amp; Pipeline Rules</h2>
        <p className="mt-1 text-xs text-muted">
          All settings persist in browser storage and immediately affect new uploads and the top header.
        </p>
      </div>

      <Divider />

      <div className="space-y-2">
        <label htmlFor="sd-company-name" className="block text-sm font-medium text-ink">
          Header Company Name
        </label>
        <Input
          id="sd-company-name"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          placeholder="Sentient Digital"
        />
        <p className="text-xs text-muted">
          Tailor the workspace branding live before showing a client demo.
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="sd-threshold" className="text-sm font-medium text-ink">
            Minimum Confidence Threshold
          </label>
          <span className="rounded-full bg-accent-tint border border-accent-tint-border px-2.5 py-0.5 text-xs font-mono font-semibold text-accent-hover tabular-nums">
            {threshold}%
          </span>
        </div>
        <input
          id="sd-threshold"
          type="range"
          min={65}
          max={98}
          step={1}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="w-full accent-accent cursor-pointer"
        />
        <p className="text-xs text-muted">
          Any uploaded document with a field confidence below {threshold}% is automatically flagged as{" "}
          <strong className="text-warning-ink">Needs Review</strong>.
        </p>
      </div>

      <div className="flex items-start justify-between gap-4 rounded-[14px] border border-border bg-surface-subtle/60 p-4">
        <div>
          <label htmlFor="sd-auto-approve" className="text-sm font-medium text-ink block cursor-pointer">
            Auto-Approve High Confidence Uploads
          </label>
          <p className="mt-1 text-xs text-muted">
            Automatically mark new documents as <strong className="text-success-ink">Approved</strong> when all fields meet ≥ {threshold}% confidence and all validations pass.
          </p>
        </div>
        <Toggle
          id="sd-auto-approve"
          checked={autoApprove}
          onChange={setAutoApprove}
          label="Auto-approve above threshold"
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="md" leftIcon={<Save className="h-4 w-4" />}>
          Save Demo Preferences
        </Button>
      </div>
    </form>
  );
}

export function SettingsForm() {
  const { settings, updateSettings, resetDemoData } = useDemoStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const settingsKey = `${settings.companyName}-${settings.confidenceThreshold}-${settings.autoApproveAboveThreshold}`;

  return (
    <div className="space-y-6 max-w-2xl">
      <SettingsFormFields
        key={settingsKey}
        initialSettings={settings}
        onSave={updateSettings}
      />

      <div className="rounded-[var(--sd-radius-card)] bg-surface border border-danger-border p-6 shadow-[var(--sd-shadow-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">Reset Demo Environment</h3>
          <p className="mt-1 text-xs text-muted">
            Restore the 9 original seeded documents, audit trails, and default settings in{" "}
            <span className="font-mono">localStorage</span>.
          </p>
        </div>
        {confirmReset ? (
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                resetDemoData();
                setConfirmReset(false);
              }}
            >
              Confirm Reset
            </Button>
          </div>
        ) : (
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmReset(true)}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            className="shrink-0"
          >
            Reset Demo Data
          </Button>
        )}
      </div>
    </div>
  );
}
