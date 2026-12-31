"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Line, RoundedBox } from "@react-three/drei";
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

  ctx.fillStyle = tokens.colors.surface;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Clean hairline inner frame
  ctx.strokeStyle = tokens.colors.borderStrong;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  // Top Swiss editorial index line
  ctx.fillStyle = spec.accentColor;
  ctx.fillRect(38, 42, 28, 3);
  ctx.fillStyle = tokens.colors.muted;
  ctx.font = "600 13px monospace";
  ctx.fillText(spec.badge, 76, 48);

  // Title & subtitle
  ctx.fillStyle = tokens.colors.ink;
  ctx.font = "600 25px sans-serif";
  ctx.fillText(spec.title, 38, 96);

  ctx.fillStyle = tokens.colors.muted;
  ctx.font = "14px monospace";
  ctx.fillText(spec.subtitle, 38, 124);

  ctx.fillStyle = tokens.colors.border;
  ctx.fillRect(38, 148, canvas.width - 76, 1.5);

  let y = 192;
  spec.rows.forEach(([k, v]) => {
    ctx.fillStyle = tokens.colors.muted;
    ctx.font = "500 12px monospace";
    ctx.fillText(k.toUpperCase(), 38, y - 6);

    ctx.fillStyle = tokens.colors.ink;
    ctx.font = "600 18px monospace";
    ctx.fillText(v, 38, y + 20);

    ctx.fillStyle = tokens.colors.border;
    ctx.fillRect(38, y + 36, canvas.width - 76, 1);

    y += 74;
  });

  // Footer total block
  ctx.fillStyle = tokens.colors.surfaceSubtle;
  ctx.fillRect(38, 526, canvas.width - 76, 86);
  ctx.strokeStyle = tokens.colors.borderStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(38, 526, canvas.width - 76, 86);

  ctx.fillStyle = tokens.colors.muted;
  ctx.font = "600 12px monospace";
  ctx.fillText(spec.totalLabel, 56, 558);

  ctx.fillStyle = tokens.colors.ink;
  ctx.font = "700 30px monospace";
  ctx.fillText(spec.totalValue, 56, 594);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPlaqueTexture(
  label: string,
  value: string,
  tag: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 440;
  canvas.height = 176;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = tokens.colors.surface;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle architectural border
  ctx.strokeStyle = tokens.colors.borderStrong;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  // Left accent hairline
  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 34, 6, 108);

  // Label
  ctx.fillStyle = tokens.colors.muted;
  ctx.font = "600 18px monospace";
  ctx.fillText(label.toUpperCase(), 48, 62);

  // Tag top right
  ctx.fillStyle = accentHex;
  ctx.font = "600 18px monospace";
  ctx.fillText(tag, 336, 62);

  // Primary value
  ctx.fillStyle = tokens.colors.ink;
  ctx.font = "700 28px monospace";
  ctx.fillText(value, 48, 122);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const PLAQUE_SPECS = [
  {
    label: "Invoice No",
    value: "INV-2026-0412",
    tag: "99%",
    accent: tokens.colors.accent,
    pos: [-1.42, 0.86, 0.44] as [number, number, number],
    anchor: [-0.72, 0.56, 0.05] as [number, number, number],
    rot: [0.02, 0.14, 0.0] as [number, number, number],
  },
  {
    label: "Supplier GSTIN",
    value: "23AAKCS4821F1ZJ",
    tag: "PASS",
    accent: tokens.colors.success,
    pos: [1.42, 0.68, 0.48] as [number, number, number],
    anchor: [0.72, 0.36, 0.05] as [number, number, number],
    rot: [0.02, -0.14, 0.0] as [number, number, number],
  },
  {
    label: "Grand Total",
    value: "INR 1,24,500",
    tag: "98%",
    accent: tokens.colors.cyan,
    pos: [-1.36, -0.78, 0.48] as [number, number, number],
    anchor: [-0.66, -0.68, 0.05] as [number, number, number],
    rot: [-0.03, 0.12, 0.0] as [number, number, number],
  },
  {
    label: "Pipeline Latency",
    value: "3.1s · VERIFIED",
    tag: "OCR",
    accent: tokens.colors.ink,
    pos: [1.38, -0.84, 0.44] as [number, number, number],
    anchor: [0.66, -0.56, 0.05] as [number, number, number],
    rot: [-0.03, -0.12, 0.0] as [number, number, number],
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
      subtitle: "TAX INVOICE  ·  INV-2026-0412",
      badge: "01 / TAX INVOICE",
      rows: [
        ["Supplier GSTIN", "23AAKCS4821F1ZJ"],
        ["Taxable Value", "₹1,05,508"],
        ["CGST (9%) + SGST (9%)", "₹18,992"],
        ["Checksum Status", "RECONCILED  ·  PASS"],
      ],
      totalLabel: "GRAND TOTAL (INR)",
      totalValue: "₹1,24,500",
      accentColor: tokens.colors.accent,
    });

    const kycTex = createDocumentCanvasTexture({
      title: "Rohan A. Kulkarni",
      subtitle: "IDENTITY VERIFICATION",
      badge: "02 / KYC RECORD",
      rows: [
        ["Masked ID", "XXXX-XXXX-4821"],
        ["Linked PAN", "BLDPK7419M"],
        ["Location", "Pune, MH 411038"],
      ],
      totalLabel: "PRIVACY POLICY",
      totalValue: "UIDAI MASKED",
      accentColor: tokens.colors.success,
    });

    const poTex = createDocumentCanvasTexture({
      title: "Mehta Logistics",
      subtitle: "PURCHASE ORDER  ·  PO-9821",
      badge: "03 / PURCHASE ORDER",
      rows: [
        ["Vendor GSTIN", "27AABCM9124K1Z9"],
        ["Delivery Date", "08 Jan 2027"],
        ["Terms", "Net 30 Days"],
      ],
      totalLabel: "CONTRACT VALUE",
      totalValue: "₹2,84,000",
      accentColor: tokens.colors.cyan,
    });

    const plaqueTexs = PLAQUE_SPECS.map((p) =>
      createPlaqueTexture(p.label, p.value, p.tag, p.accent)
    );

    return { mainTex, kycTex, poTex, plaqueTexs };
  }, []);

  useEffect(() => {
    return () => {
      textures.mainTex.dispose();
      textures.kycTex.dispose();
      textures.poTex.dispose();
      textures.plaqueTexs.forEach((t) => t.dispose());
    };
  }, [textures]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const scrollP = scrollProgressRef.current;

    if (clusterRef.current) {
      const targetRotY = mouseRef.current.x * 0.095;
      const targetRotX = -mouseRef.current.y * 0.075 - scrollP * 0.22;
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
        -scrollP * 0.45,
        0.08
      );
    }

    if (scanBeamRef.current) {
      scanBeamRef.current.position.y = Math.sin(t * 1.35) * 0.96;
    }

    if (leftSheetRef.current) {
      leftSheetRef.current.position.x = THREE.MathUtils.lerp(
        leftSheetRef.current.position.x,
        -1.14 - scrollP * 0.65,
        0.08
      );
    }
    if (rightSheetRef.current) {
      rightSheetRef.current.position.x = THREE.MathUtils.lerp(
        rightSheetRef.current.position.x,
        1.16 + scrollP * 0.65,
        0.08
      );
    }
  });

  return (
    <group ref={clusterRef} position={[0, 0.04, 0]}>
      {/* Central Tax Invoice Sheet */}
      <Float speed={1.5} rotationIntensity={0.05} floatIntensity={0.22}>
        <group>
          <RoundedBox args={[1.86, 2.4, 0.045]} radius={0.045} smoothness={4}>
            <meshStandardMaterial
              color={tokens.colors.paperEdge}
              roughness={0.5}
              metalness={0.04}
            />
          </RoundedBox>
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[1.78, 2.31]} />
            <meshBasicMaterial map={textures.mainTex} toneMapped={false} />
          </mesh>

          {/* Subtle Precision Laser Scan Line */}
          <mesh ref={scanBeamRef} position={[0, 0, 0.045]}>
            <planeGeometry args={[1.9, 0.032]} />
            <meshBasicMaterial
              color={tokens.colors.accent}
              transparent
              opacity={0.48}
              depthWrite={false}
            />
          </mesh>
        </group>
      </Float>

      {/* Left Floating Sheet (KYC) */}
      <group
        ref={leftSheetRef}
        position={[-1.14, -0.18, -0.78]}
        rotation={[0.06, 0.28, 0.06]}
      >
        <Float speed={1.2} rotationIntensity={0.08} floatIntensity={0.24}>
          <RoundedBox args={[1.38, 1.78, 0.035]} radius={0.04} smoothness={4}>
            <meshStandardMaterial color={tokens.colors.border} roughness={0.55} />
          </RoundedBox>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.32, 1.71]} />
            <meshBasicMaterial map={textures.kycTex} toneMapped={false} />
          </mesh>
        </Float>
      </group>

      {/* Right Floating Sheet (PO) */}
      <group
        ref={rightSheetRef}
        position={[1.16, 0.16, -0.82]}
        rotation={[-0.05, -0.28, -0.05]}
      >
        <Float speed={1.25} rotationIntensity={0.08} floatIntensity={0.24}>
          <RoundedBox args={[1.38, 1.78, 0.035]} radius={0.04} smoothness={4}>
            <meshStandardMaterial color={tokens.colors.border} roughness={0.55} />
          </RoundedBox>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.32, 1.71]} />
            <meshBasicMaterial map={textures.poTex} toneMapped={false} />
          </mesh>
        </Float>
      </group>

      {/* Crisp 3D Extracted-Data Plaques (Pure WebGL — Zero DOM Clipping) */}
      {PLAQUE_SPECS.map((plaque, idx) => (
        <group key={plaque.label}>
          <Line
            points={[plaque.anchor, plaque.pos]}
            color={tokens.colors.borderStrong}
            lineWidth={1}
            transparent
            opacity={0.75}
            dashed
            dashSize={0.07}
            gapSize={0.05}
          />
          <Float speed={1.6 + idx * 0.15} floatIntensity={0.14} rotationIntensity={0.03}>
            <group position={plaque.pos} rotation={plaque.rot}>
              <RoundedBox args={[1.12, 0.45, 0.028]} radius={0.025} smoothness={3}>
                <meshStandardMaterial color={tokens.colors.border} roughness={0.4} />
              </RoundedBox>
              <mesh position={[0, 0, 0.016]}>
                <planeGeometry args={[1.09, 0.43]} />
                <meshBasicMaterial
                  map={textures.plaqueTexs[idx]}
                  toneMapped={false}
                />
              </mesh>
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
      <div className="w-full max-w-[360px] rounded-[var(--sd-radius-card)] bg-surface border border-border-strong p-6 shadow-[var(--sd-shadow-paper)] space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted">
            01 / TAX INVOICE
          </span>
          <span className="text-[11px] font-mono font-semibold text-success-ink">
            98% CONF
          </span>
        </div>
        <div>
          <p className="text-base font-semibold text-ink">Sharma Traders Pvt Ltd</p>
          <p className="mt-1 text-xs font-mono text-muted">GSTIN: 23AAKCS4821F1ZJ</p>
        </div>
        <div className="rounded-[12px] bg-surface-subtle border border-border p-3.5 flex items-center justify-between">
          <span className="text-xs font-mono text-muted">GRAND TOTAL</span>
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
      className="relative h-[360px] sm:h-[460px] lg:h-[540px] w-full"
    >
      {webglOk === false ? (
        fallback
      ) : webglOk === true ? (
        <WebGLErrorBoundary fallback={fallback}>
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0, 6.8], fov: 36 }}
            frameloop={inView ? "always" : "demand"}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
            className="h-full w-full"
          >
            <ambientLight intensity={1.45} />
            <directionalLight position={[4, 6, 5]} intensity={1.15} />
            <directionalLight position={[-4, -2, 3]} intensity={0.4} color={tokens.colors.auroraCyan} />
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
