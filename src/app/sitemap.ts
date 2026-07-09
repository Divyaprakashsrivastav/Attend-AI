import type { MetadataRoute } from "next";

import { siteConfig } from "@/config";
import { ROUTES } from "@/constants";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteConfig.url}${ROUTES.home}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
