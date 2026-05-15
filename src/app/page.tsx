import Link from "next/link";
import { LandingNav } from "@/components/landing/landing-nav";
import { Hero } from "@/components/landing/hero";
import { LogoCloud } from "@/components/landing/logo-cloud";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { ExtractionShowcase } from "@/components/landing/extraction-showcase";
import { Workflow } from "@/components/landing/workflow";
import { DashboardPreview } from "@/components/landing/dashboard-preview";
import { Testimonials } from "@/components/landing/testimonials";
import { CTA } from "@/components/landing/cta";
import { LandingFooter } from "@/components/landing/landing-footer";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* background flourishes */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-mesh opacity-70" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[600px] bg-gradient-radial" />
      <div className="pointer-events-none absolute inset-0 -z-10 grid-bg opacity-30" />

      <LandingNav />
      <main>
        <Hero />
        <LogoCloud />
        <FeatureGrid />
        <ExtractionShowcase />
        <Workflow />
        <DashboardPreview />
        <Testimonials />
        <CTA />
      </main>
      <LandingFooter />
    </div>
  );
}
