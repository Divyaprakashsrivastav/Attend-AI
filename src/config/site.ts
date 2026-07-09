export const siteConfig = {
  name: "AttendAI",
  title: "AttendAI — Smart Attendance & Proxy Detection",
  description:
    "AI-powered attendance management and proxy detection for schools, colleges, and universities. Accurate, scalable, and built for modern institutions.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "https://attendai.com",
  ogImage: "/og.png",
  links: {
    twitter: "https://twitter.com/attendai",
    github: "https://github.com/attendai",
  },
  keywords: [
    "attendance management",
    "proxy detection",
    "school attendance",
    "university attendance",
    "AI attendance",
    "smart attendance",
    "education technology",
  ],
} as const;

export type SiteConfig = typeof siteConfig;
