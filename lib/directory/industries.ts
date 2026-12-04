export const INDUSTRIES = [
  { id: "ai", label: "AI" },
  { id: "software", label: "Software & SaaS" },
  { id: "fintech", label: "Fintech" },
  { id: "biotech", label: "Biotech & life sciences" },
  { id: "health", label: "Health & wellness" },
  { id: "legal", label: "Legal & compliance" },
  { id: "education", label: "Education" },
  { id: "media", label: "Media & creative" },
  { id: "design", label: "Design" },
  { id: "productivity", label: "Productivity" },
  { id: "ecommerce", label: "E-commerce" },
  { id: "logistics", label: "Logistics & transport" },
  { id: "construction", label: "Construction & trades" },
  { id: "real-estate", label: "Real estate" },
  { id: "professional-services", label: "Professional services" },
  { id: "manufacturing", label: "Manufacturing" },
  { id: "food-and-drink", label: "Food & drink" },
  { id: "restaurant", label: "Restaurant & café" },
  { id: "retail", label: "Retail" },
  { id: "beauty", label: "Beauty & personal care" },
  { id: "hospitality", label: "Hospitality & travel" },
  { id: "other", label: "Other" },
] as const;

export type IndustryId = (typeof INDUSTRIES)[number]["id"];

export const INDUSTRY_IDS = INDUSTRIES.map((industry) => industry.id) as [
  IndustryId,
  ...IndustryId[],
];

const byId = new Map<string, string>(
  INDUSTRIES.map((industry) => [industry.id, industry.label]),
);

export function industryLabel(id: string): string {
  return byId.get(id) ?? id;
}
