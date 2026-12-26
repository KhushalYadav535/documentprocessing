import React from "react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { SettingsForm } from "@/components/organisms/SettingsForm";

export default function SettingsPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Demo Controls"
        title="Settings &"
        italicWord="Calibration"
        subtitle="Tune review confidence thresholds, auto-approval rules, live branding, or reset the browser sandbox."
      />
      <SettingsForm />
    </AppShell>
  );
}
