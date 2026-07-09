import {
  DashboardPreview,
  FAQ,
  FeatureGrid,
  HeroSection,
  HowItWorks,
  LandingFooter,
  LandingNavbar,
  Pricing,
  Statistics,
  Testimonials,
} from "@/components/landing";

export default function HomePage() {
  return (
    <>
      <LandingNavbar />
      <HeroSection />
      <FeatureGrid />
      <HowItWorks />
      <DashboardPreview />
      <Statistics />
      <Testimonials />
      <Pricing />
      <FAQ />
      <LandingFooter />
    </>
  );
}
