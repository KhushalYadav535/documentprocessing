"use client";

import React, { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

export interface TiltSpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  borderBeam?: boolean;
}

export function TiltSpotlightCard({
  children,
  className,
  onClick,
  borderBeam = false,
}: TiltSpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springX = useSpring(mouseX, { stiffness: 260, damping: 24 });
  const springY = useSpring(mouseY, { stiffness: 260, damping: 24 });

  // Capped at <= 8deg tilt per PRD §11.2
  const rotateX = useTransform(springY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-7, 7]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseX.set(px - 0.5);
    mouseY.set(py - 0.5);
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <motion.div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 1000,
      }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "group relative rounded-[var(--sd-radius-card)] p-[1px] overflow-hidden",
        "bg-gradient-to-br from-border via-border to-border hover:from-accent/45 hover:via-cyan/45 hover:to-accent/35 transition-colors duration-300",
        onClick && "cursor-pointer",
        className
      )}
    >
      {borderBeam && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 sd-border-beam"
        />
      )}

      <div className="relative z-10 h-full w-full rounded-[calc(var(--sd-radius-card)-1px)] bg-surface p-6 shadow-[var(--sd-shadow-card)] group-hover:shadow-[var(--sd-shadow-card-hover)] transition-shadow duration-300 overflow-hidden">
        {/* Cursor-following Aceternity-style soft glare highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: glare.opacity * 0.45,
            background: `radial-gradient(320px circle at ${glare.x}% ${glare.y}%, var(--sd-accent-tint), transparent 70%)`,
          }}
        />
        <div className="relative z-10 h-full">{children}</div>
      </div>
    </motion.div>
  );
}
