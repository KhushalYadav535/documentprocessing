"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Html, Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { tokens } from "@/lib/tokens";
import { useIsClient } from "@/lib/useMediaHooks";
import { isWebGLAvailable, WebGLErrorBoundary } from "./WebGLGuard";

interface SheetSpec {
  title: string;
  subtitle: string;
  badge: string;
  rows: [string, string][];
  totalLabel: string;
  totalValue: string;
  accentColor: string;
}

function createDocumentCanvasTexture(spec: SheetSpec): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 660;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Paper background
  ctx.fillStyle = tokens.colors.surface;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle top bar
  ctx.fillStyle = spec.accentColor;
  ctx.fillRect(0, 0, canvas.width, 14);

  // Subtle inner card border
  ctx.strokeStyle = tokens.colors.border;
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 24, canvas.width - 28, canvas.height - 38);

  // Badge
  ctx.fillStyle = tokens.colors.accentTint;
  ctx.fillRect(36, 48, 176, 30);
  ctx.fillStyle = spec.accentColor;
  ctx.font = "bold 15px monospace";
  ctx.fillText(spec.badge, 48, 68);

  // Title & subtitle
  ctx.fillStyle = tokens.colors.ink;
  ctx.font = "bold 26px sans-serif";
  ctx.fillText(spec.title, 36, 118);

  ctx.fillStyle = tokens.colors.muted;
  ctx.font = "16px monospace";
  ctx.fillText(spec.subtitle, 36, 148);

  // Divider
  ctx.fillStyle = tokens.colors.border;
  ctx.fillRect(36, 174, canvas.width - 72, 2);

  // Extracted key-value rows
  let y = 218;
  spec.rows.forEach(([k, v]) => {
    ctx.fillStyle = tokens.colors.surfaceSubtle;
    ctx.fillRect(36, y - 24, canvas.width - 72, 54);
    ctx.strokeStyle = tokens.colors.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, y - 24, canvas.width - 72, 54);

    ctx.fillStyle = tokens.colors.muted;
    ctx.font = "13px sans-serif";
    ctx.fillText(k.toUpperCase(), 52, y - 4);

    ctx.fillStyle = tokens.colors.ink;
    ctx.font = "bold 18px monospace";
    ctx.fillText(v, 52, y + 19);

    y += 72;
  });

  // Total highlight box
  ctx.fillStyle = tokens.colors.accentTint;
  ctx.fillRect(36, 530, canvas.width - 72, 84);
  ctx.strokeStyle = tokens.colors.accentTintBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 530, canvas.width - 72, 84);

  ctx.fillStyle = tokens.colors.accentHover;
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(spec.totalLabel, 54, 560);

  ctx.fillStyle = tokens.colors.ink;
  ctx.font = "bold 30px monospace";
  ctx.fillText(spec.totalValue, 54, 596);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const ORBIT_CHIPS = [
  {
    label: "Invoice No",
    value: "ST/26-27/0418",
    pos: [-2.15, 0.92, 0.55] as [number, number, number],
    anchor: [-0.75, 0.55, 0.08] as [number, number, number],
    badge: "99%",
  },
  {
    label: "GSTIN Verified",
    value: "23AAKCS4821F1Z5",
    pos: [2.12, 0.72, 0.62] as [number, number, number],
    anchor: [0.75, 0.35, 0.08] as [number, number, number],
    badge: "PASS",
  },
  {
    label: "Grand Total",
    value: "₹1,24,500",
    pos: [-2.05, -0.82, 0.65] as [number, number, number],
    anchor: [-0.65, -0.78, 0.08] as [number, number, number],
    badge: "97%",
  },
  {
    label: "Confidence Score",
    value: "98.2% · 3.1s",
    pos: [1.98, -0.88, 0.55] as [number, number, number],
    anchor: [0.65, -0.58, 0.08] as [number, number, number],
    badge: "AI OCR",
  },
];

function DocumentCluster({
  mouseRef,
  scrollProgressRef,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  const clusterRef = useRef<THREE.Group>(null);
  const scanBeamRef = useRef<THREE.Mesh>(null);
  const leftSheetRef = useRef<THREE.Group>(null);
  const rightSheetRef = useRef<THREE.Group>(null);

  const textures = useMemo(() => {
    const mainTex = createDocumentCanvasTexture({
      title: "Sharma Traders Pvt Ltd",
      subtitle: "TAX INVOICE · ST/26-27/0418",
      badge: "GST TAX INVOICE",
      rows: [
        ["Supplier GSTIN", "23AAKCS4821F1Z5"],
        ["Taxable Value", "₹1,05,508"],
        ["CGST (9%) + SGST (9%)", "₹18,992"],
        ["Validation Status", "Checksum & Totals Verified ✓"],
      ],
      totalLabel: "EXTRACTED GRAND TOTAL",
      totalValue: "₹1,24,500",
      accentColor: tokens.colors.accent,
    });

    const kycTex = createDocumentCanvasTexture({
      title: "Rohan A. Kulkarni",
      subtitle: "MASKED UIDAI KYC RECORD",
      badge: "KYC / IDENTITY",
      rows: [
        ["Masked ID Number", "XXXX-XXXX-4821"],
        ["Linked PAN", "BLDPK7419M"],
        ["City / PIN", "Kothrud, Pune 411038"],
      ],
      totalLabel: "COMPLIANCE STATUS",
      totalValue: "MASKED · SAFE",
      accentColor: tokens.colors.success,
    });

    const poTex = createDocumentCanvasTexture({
      title: "Mehta Logistics",
      subtitle: "PURCHASE ORDER · PO-9821",
      badge: "PURCHASE ORDER",
      rows: [
        ["Vendor GSTIN", "27AABCM9124K1Z2"],
        ["Delivery Target", "08 Jan 2027 · Thane"],
        ["Payment Terms", "Net 30 Days"],
      ],
      totalLabel: "PO CONTRACT VALUE",
      totalValue: "₹2,84,000",
      accentColor: tokens.colors.cyan,
    });

    return { mainTex, kycTex, poTex };
  }, []);

  useEffect(() => {
    return () => {
      textures.mainTex.dispose();
      textures.kycTex.dispose();
      textures.poTex.dispose();
    };
  }, [textures]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const scrollP = scrollProgressRef.current;

    if (clusterRef.current) {
      // Smooth cursor parallax capped within ~6 degrees (0.105 rad) per PRD §11.1
      const targetRotY = mouseRef.current.x * 0.105;
      const targetRotX = -mouseRef.current.y * 0.085 - scrollP * 0.25;
      clusterRef.current.rotation.y = THREE.MathUtils.lerp(
        clusterRef.current.rotation.y,
        targetRotY,
        0.07
      );
      clusterRef.current.rotation.x = THREE.MathUtils.lerp(
        clusterRef.current.rotation.x,
        targetRotX,
        0.07
      );
      clusterRef.current.position.y = THREE.MathUtils.lerp(
        clusterRef.current.position.y,
        -scrollP * 0.6,
        0.08
      );
    }

    // Sweeping AI optical scanner beam across central document
    if (scanBeamRef.current) {
      scanBeamRef.current.position.y = Math.sin(t * 1.45) * 1.05;
    }

    // Secondary sheets drift subtly apart as user scrolls down
    if (leftSheetRef.current) {
      leftSheetRef.current.position.x = THREE.MathUtils.lerp(
        leftSheetRef.current.position.x,
        -1.55 - scrollP * 1.1,
        0.08
      );
    }
    if (rightSheetRef.current) {
      rightSheetRef.current.position.x = THREE.MathUtils.lerp(
        rightSheetRef.current.position.x,
        1.58 + scrollP * 1.1,
        0.08
      );
    }
  });

  return (
    <group ref={clusterRef} position={[0, 0.05, 0]}>
      {/* Central Transforming Tax Invoice Sheet */}
      <Float speed={1.6} rotationIntensity={0.08} floatIntensity={0.28}>
        <group>
          <RoundedBox args={[2.1, 2.7, 0.05]} radius={0.06} smoothness={4}>
            <meshStandardMaterial
              color={tokens.colors.paperEdge}
              roughness={0.45}
              metalness={0.04}
            />
          </RoundedBox>
          <mesh position={[0, 0, 0.028]}>
            <planeGeometry args={[2.02, 2.6]} />
            <meshBasicMaterial map={textures.mainTex} toneMapped={false} />
          </mesh>

          {/* Sweeping AI Laser Scan Bar */}
          <mesh ref={scanBeamRef} position={[0, 0, 0.055]}>
            <planeGeometry args={[2.18, 0.08]} />
            <meshBasicMaterial
              color={tokens.colors.cyan}
              transparent
              opacity={0.42}
              depthWrite={false}
            />
          </mesh>
        </group>
      </Float>

      {/* Left Floating Secondary Sheet (KYC) */}
      <group
        ref={leftSheetRef}
        position={[-1.55, -0.25, -0.85]}
        rotation={[0.08, 0.34, 0.08]}
      >
        <Float speed={1.25} rotationIntensity={0.12} floatIntensity={0.32}>
          <RoundedBox args={[1.55, 2.0, 0.04]} radius={0.05} smoothness={4}>
            <meshStandardMaterial color={tokens.colors.border} roughness={0.5} />
          </RoundedBox>
          <mesh position={[0, 0, 0.024]}>
            <planeGeometry args={[1.48, 1.92]} />
            <meshBasicMaterial map={textures.kycTex} toneMapped={false} />
          </mesh>
        </Float>
      </group>

      {/* Right Floating Secondary Sheet (PO) */}
      <group
        ref={rightSheetRef}
        position={[1.58, 0.25, -0.92]}
        rotation={[-0.06, -0.32, -0.07]}
      >
        <Float speed={1.35} rotationIntensity={0.12} floatIntensity={0.32}>
          <RoundedBox args={[1.55, 2.0, 0.04]} radius={0.05} smoothness={4}>
            <meshStandardMaterial color={tokens.colors.border} roughness={0.5} />
          </RoundedBox>
          <mesh position={[0, 0, 0.024]}>
            <planeGeometry args={[1.48, 1.92]} />
            <meshBasicMaterial map={textures.poTex} toneMapped={false} />
          </mesh>
        </Float>
      </group>

      {/* Orbiting Extracted-Field Glassmorphism Chips + Connecting Beams */}
      {ORBIT_CHIPS.map((chip, idx) => (
        <group key={chip.label}>
          <Line
            points={[chip.anchor, chip.pos]}
            color={idx % 2 === 0 ? tokens.colors.accent : tokens.colors.cyan}
            lineWidth={1.2}
            transparent
            opacity={0.42}
            dashed
            dashSize={0.09}
            gapSize={0.06}
          />
          <Float speed={1.8 + idx * 0.2} floatIntensity={0.2} rotationIntensity={0}>
            <group position={chip.pos}>
              <Html center transform={false}>
                <div
                  className={`pointer-events-none select-none rounded-[14px] border border-border-strong bg-surface/92 backdrop-blur-md px-3 py-2 shadow-[var(--sd-shadow-float)] min-w-[148px] ${
                    idx >= 2 ? "hidden sm:block" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted">
                      {chip.label}
                    </span>
                    <span className="rounded-full bg-accent-tint px-1.5 py-0.5 text-[9px] font-mono font-semibold text-accent-hover">
                      {chip.badge}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-mono font-semibold text-ink whitespace-nowrap">
                    {chip.value}
                  </p>
                </div>
              </Html>
            </group>
          </Float>
        </group>
      ))}
    </group>
  );
}

export function Hero3DCanvas() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const scrollProgressRef = useRef(0);
  const [inView, setInView] = useState(true);
  const isClient = useIsClient();
  const webglOk = isClient ? isWebGLAvailable() : null;

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);

    const onScroll = () => {
      const progress = Math.min(1, Math.max(0, window.scrollY / 650));
      scrollProgressRef.current = progress;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseRef.current = { x: nx, y: ny };
  };

  const handleMouseLeave = () => {
    mouseRef.current = { x: 0, y: 0 };
  };

  const fallback = (
    <div className="h-full w-full flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] rounded-[var(--sd-radius-card)] bg-surface border border-border-strong p-6 shadow-[var(--sd-shadow-paper)] space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <span className="text-xs font-mono font-semibold text-accent">GST TAX INVOICE</span>
          <span className="rounded-full bg-success-tint px-2.5 py-0.5 text-[11px] font-medium text-success-ink">
            98% Confidence
          </span>
        </div>
        <p className="text-sm font-semibold text-ink">Sharma Traders Pvt Ltd</p>
        <p className="text-xs font-mono text-muted">GSTIN: 23AAKCS4821F1Z5</p>
        <div className="rounded-[10px] bg-accent-tint/60 border border-accent-tint-border p-3 flex items-center justify-between">
          <span className="text-xs font-medium text-accent-hover">Grand Total</span>
          <span className="text-base font-mono font-bold text-ink">₹1,24,500</span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      ref={wrapperRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-[340px] sm:h-[460px] lg:h-[540px] w-full"
    >
      {webglOk === false ? (
        fallback
      ) : webglOk === true ? (
        <WebGLErrorBoundary fallback={fallback}>
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0, 5.2], fov: 42 }}
            frameloop={inView ? "always" : "demand"}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
            className="h-full w-full"
          >
            <ambientLight intensity={1.35} />
            <directionalLight position={[4, 6, 5]} intensity={1.2} />
            <directionalLight position={[-4, -2, 3]} intensity={0.45} color={tokens.colors.auroraCyan} />
            <DocumentCluster
              mouseRef={mouseRef}
              scrollProgressRef={scrollProgressRef}
            />
          </Canvas>
        </WebGLErrorBoundary>
      ) : null}
    </div>
  );
}
