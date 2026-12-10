import type { MetadataRoute } from "next";
import { getPublishedBusinesses } from "@/lib/directory/data";
import { abs } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const businesses = getPublishedBusinesses();
  const latest = businesses.map((business) => business.lastVerified).sort().at(-1);
  const pages: MetadataRoute.Sitemap = [
    { url: abs("/"), lastModified: latest, changeFrequency: "weekly", priority: 1 },
    { url: abs("/jobs"), lastModified: latest, changeFrequency: "weekly", priority: 0.7 },
    { url: abs("/about"), changeFrequency: "monthly", priority: 0.5 },
    { url: abs("/list"), changeFrequency: "monthly", priority: 0.5 },
    { url: abs("/suggest"), changeFrequency: "monthly", priority: 0.3 },
    { url: abs("/privacy"), changeFrequency: "yearly", priority: 0.2 }
  ];
  return [
    ...pages,
    ...businesses.map((business) => ({
      url: abs(`/businesses/${business.slug}`),
      lastModified: business.lastVerified,
      changeFrequency: "monthly" as const,
      priority: 0.6
    }))
  ];
}
