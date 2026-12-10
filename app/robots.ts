import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";

const AI_CRAWLERS = [
  "OAI-SearchBot", "ChatGPT-User", "GPTBot", "PerplexityBot", "Perplexity-User",
  "ClaudeBot", "Claude-User", "Google-Extended", "Applebot-Extended", "Bingbot"
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/" },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: "/api/" }
    ],
    sitemap: abs("/sitemap.xml"),
    host: abs("/")
  };
}
