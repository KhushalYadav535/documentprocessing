import React from "react";
import { SmoothLandingShell } from "@/components/organisms/landing/SmoothLandingShell";
import { ScrollProgressHairline } from "@/components/organisms/landing/ScrollProgressHairline";
import { LandingNav } from "@/components/organisms/landing/LandingNav";
import { Hero3DSection } from "@/components/organisms/landing/Hero3DSection";
import { LogoMarquee } from "@/components/organisms/landing/LogoMarquee";
import { InteractiveFlowTheater } from "@/components/organisms/landing/InteractiveFlowTheater";
import { HowItWorksSection } from "@/components/organisms/landing/HowItWorksSection";
import { SolutionsGrid } from "@/components/organisms/landing/SolutionsGrid";
import { FeatureSplits } from "@/components/organisms/landing/FeatureSplits";
import { MetricsBand } from "@/components/organisms/landing/MetricsBand";
import { UseCasesSection } from "@/components/organisms/landing/UseCasesSection";
import { FaqAccordion } from "@/components/organisms/landing/FaqAccordion";
import { LandingCtaAndFooter } from "@/components/organisms/landing/LandingCtaAndFooter";

export default function LandingPage() {
  return (
    <SmoothLandingShell>
      <ScrollProgressHairline />
      <LandingNav />
      <main>
        <Hero3DSection />
        <LogoMarquee />
        <InteractiveFlowTheater />
        <HowItWorksSection />
        <SolutionsGrid />
        <FeatureSplits />
        <MetricsBand />
        <UseCasesSection />
        <FaqAccordion />
      </main>
      <LandingCtaAndFooter />
    </SmoothLandingShell>
  );
}
