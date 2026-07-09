import type { Metadata } from "next";

import { DesignSystemShowcase } from "@/components/design-system/design-system-showcase";

export const metadata: Metadata = {
  title: "Design System",
  description:
    "AttendAI design system — reusable UI components built with shadcn/ui, Tailwind CSS, and Framer Motion.",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
