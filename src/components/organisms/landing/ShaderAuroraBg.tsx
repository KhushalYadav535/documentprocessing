"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { tokens } from "@/lib/tokens";
import { useIsClient, usePrefersReducedMotion } from "@/lib/useMediaHooks";
import { isWebGLAvailable, WebGLErrorBoundary } from "./WebGLGuard";

function AuroraShaderPlane({ paused }: { paused: boolean }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBg: { value: new THREE.Color(tokens.colors.bg) },
      uIndigo: { value: new THREE.Color(tokens.colors.auroraIndigo) },
      uCyan: { value: new THREE.Color(tokens.colors.auroraCyan) },
      uPearl: { value: new THREE.Color(tokens.colors.surface) },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!paused && matRef.current) {
      matRef.current.uniforms.uTime.value += delta * 0.32;
    }
  });

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform vec3 uBg;
    uniform vec3 uIndigo;
    uniform vec3 uCyan;
    uniform vec3 uPearl;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.02;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = vUv;
      float n1 = fbm(uv * 2.2 + vec2(uTime * 0.25, -uTime * 0.15));
      float n2 = fbm(uv * 2.8 + vec2(-uTime * 0.18, uTime * 0.22) + n1 * 0.65);

      vec3 tint = mix(uBg, uPearl, 0.45);
      tint = mix(tint, uIndigo, smoothstep(0.35, 0.85, n1) * 0.14);
      tint = mix(tint, uCyan, smoothstep(0.4, 0.9, n2) * 0.13);

      float radial = 1.0 - smoothstep(0.25, 0.78, distance(uv, vec2(0.55, 0.48)));
      vec3 finalColor = mix(uBg, tint, radial);
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  return (
    <mesh scale={[12, 8, 1]}>
      <planeGeometry args={[1, 1, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        depthWrite={false}
      />
    </mesh>
  );
}

export function ShaderAuroraBg({ className }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const isClient = useIsClient();
  const reducedMotion = usePrefersReducedMotion();
  const webglOk = isClient && isWebGLAvailable();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const staticFallback = (
    <div
      className="h-full w-full"
      style={{
        background:
          "radial-gradient(60% 60% at 65% 35%, var(--sd-accent-tint) 0%, transparent 70%), radial-gradient(45% 45% at 30% 65%, var(--sd-cyan-tint) 0%, transparent 70%)",
      }}
    />
  );

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={className ?? "pointer-events-none absolute inset-0 -z-10 overflow-hidden"}
    >
      {reducedMotion || !webglOk ? (
        staticFallback
      ) : (
        <WebGLErrorBoundary fallback={staticFallback}>
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 3], fov: 45 }}
            frameloop={inView ? "always" : "demand"}
            gl={{ antialias: false, powerPreference: "low-power" }}
            className="h-full w-full"
          >
            <AuroraShaderPlane paused={!inView} />
          </Canvas>
        </WebGLErrorBoundary>
      )}
    </div>
  );
}
