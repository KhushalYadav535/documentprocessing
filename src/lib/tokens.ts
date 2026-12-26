// Single source of truth for all Sentient Digital design tokens.
// Hex colors live ONLY in this file and are injected as CSS custom properties in RootLayout.

export const tokens = {
  colors: {
    // Light theme canvas & surfaces (PRD §9.1)
    bg: "#F7F8FA",
    surface: "#FFFFFF",
    surfaceSubtle: "#F9FAFB",
    surfaceElevated: "#FFFFFF",
    surfaceHover: "#F2F4F7",

    // Typography & Ink
    ink: "#101828",
    inkSecondary: "#344054",
    muted: "#667085",
    mutedLight: "#98A2B3",

    // Borders & Hairlines
    border: "#EAECF0",
    borderStrong: "#D0D5DD",

    // Brand Accents (used sparingly)
    accent: "#4F46E5",
    accentHover: "#4338CA",
    accentTint: "#EEF2FF",
    accentTintBorder: "#C7D2FE",

    cyan: "#06B6D4",
    cyanHover: "#0891B2",
    cyanTint: "#ECFEFF",
    cyanTintBorder: "#A5F3FC",

    // Semantic Status
    success: "#12B76A",
    successInk: "#027A48",
    successTint: "#ECFDF3",
    successBorder: "#ABEFC6",

    warning: "#F79009",
    warningInk: "#B54708",
    warningTint: "#FFFAEB",
    warningBorder: "#FEDF89",

    danger: "#F04438",
    dangerInk: "#B42318",
    dangerTint: "#FEF3F2",
    dangerBorder: "#FECDCA",

    // Code / JSON block exception (PRD §9.4)
    codeBg: "#0F172A",
    codeSurface: "#1E293B",
    codeInk: "#E2E8F0",
    codeMuted: "#94A3B8",
    codeKey: "#7DD3FC",
    codeString: "#86EFAC",
    codeNumber: "#FCD34D",

    // 3D & Shader soft light-mode highlights
    paperEdge: "#E2E8F0",
    paperLine: "#CBD5E1",
    auroraIndigo: "#6366F1",
    auroraCyan: "#22D3EE",
    auroraPearl: "#F1F5F9",
  },
  spacing: {
    unit: 4, // 4px base scale
    gutterDesktop: "32px",
    gutterMobile: "16px",
    sidebarWidth: "260px",
    sidebarCollapsedWidth: "76px",
    maxContentWidth: "1280px",
  },
  radius: {
    card: "20px",
    control: "12px",
    sm: "8px",
    pill: "999px",
  },
  shadows: {
    card: "0 1px 2px rgba(16, 24, 40, 0.05), 0 8px 24px -12px rgba(16, 24, 40, 0.12)",
    cardHover: "0 4px 8px rgba(16, 24, 40, 0.06), 0 18px 36px -14px rgba(79, 70, 229, 0.16)",
    float: "0 12px 32px -8px rgba(16, 24, 40, 0.14), 0 2px 6px rgba(16, 24, 40, 0.04)",
    paper: "0 20px 50px -15px rgba(16, 24, 40, 0.16), 0 1px 3px rgba(16, 24, 40, 0.06)",
    focusRing: "0 0 0 3px rgba(79, 70, 229, 0.22)",
  },
  typography: {
    display: { size: "32px", lineHeight: "38px", tracking: "-0.025em" },
    h1: { size: "24px", lineHeight: "30px", tracking: "-0.02em" },
    h2: { size: "18px", lineHeight: "24px", tracking: "-0.01em" },
    body: { size: "14px", lineHeight: "20px", tracking: "0em" },
    caption: { size: "12px", lineHeight: "16px", tracking: "0.01em" },
  },
} as const;

export function getTokensCssString(): string {
  const c = tokens.colors;
  const r = tokens.radius;
  const s = tokens.shadows;
  return `
    :root {
      --sd-bg: ${c.bg};
      --sd-surface: ${c.surface};
      --sd-surface-subtle: ${c.surfaceSubtle};
      --sd-surface-hover: ${c.surfaceHover};
      --sd-ink: ${c.ink};
      --sd-ink-secondary: ${c.inkSecondary};
      --sd-muted: ${c.muted};
      --sd-muted-light: ${c.mutedLight};
      --sd-border: ${c.border};
      --sd-border-strong: ${c.borderStrong};
      --sd-accent: ${c.accent};
      --sd-accent-hover: ${c.accentHover};
      --sd-accent-tint: ${c.accentTint};
      --sd-accent-tint-border: ${c.accentTintBorder};
      --sd-cyan: ${c.cyan};
      --sd-cyan-hover: ${c.cyanHover};
      --sd-cyan-tint: ${c.cyanTint};
      --sd-cyan-tint-border: ${c.cyanTintBorder};
      --sd-success: ${c.success};
      --sd-success-ink: ${c.successInk};
      --sd-success-tint: ${c.successTint};
      --sd-success-border: ${c.successBorder};
      --sd-warning: ${c.warning};
      --sd-warning-ink: ${c.warningInk};
      --sd-warning-tint: ${c.warningTint};
      --sd-warning-border: ${c.warningBorder};
      --sd-danger: ${c.danger};
      --sd-danger-ink: ${c.dangerInk};
      --sd-danger-tint: ${c.dangerTint};
      --sd-danger-border: ${c.dangerBorder};
      --sd-code-bg: ${c.codeBg};
      --sd-code-surface: ${c.codeSurface};
      --sd-code-ink: ${c.codeInk};
      --sd-code-muted: ${c.codeMuted};
      --sd-code-key: ${c.codeKey};
      --sd-code-string: ${c.codeString};
      --sd-code-number: ${c.codeNumber};
      --sd-paper-edge: ${c.paperEdge};
      --sd-paper-line: ${c.paperLine};
      --sd-radius-card: ${r.card};
      --sd-radius-control: ${r.control};
      --sd-radius-sm: ${r.sm};
      --sd-radius-pill: ${r.pill};
      --sd-shadow-card: ${s.card};
      --sd-shadow-card-hover: ${s.cardHover};
      --sd-shadow-float: ${s.float};
      --sd-shadow-paper: ${s.paper};
      --sd-focus-ring: ${s.focusRing};
    }
  `;
}
