export const CATEGORY_IDS = ["startup", "smb", "large"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

/** What the visitor picks in the filter. "storefront" is a subset of "smb". */
export type CategoryFilter = "all" | CategoryId | "storefront";

export const CATEGORY_INFO = {
  startup: {
    label: "Startup",
    pluralLabel: "Startups",
    definition:
      "A venture-scale or innovation-led company building a product or technology business, such as software, AI, biotech or fintech. Being new or small does not make a business a startup.",
    badgeClass: "bg-startup-50 text-startup-700 ring-startup-200",
    dotClass: "bg-startup-600",
  },
  smb: {
    label: "Small & medium business",
    pluralLabel: "Small & medium businesses",
    definition:
      "An established or local business that is not a startup: agencies, trades, professional services, manufacturers, distributors and similar companies.",
    badgeClass: "bg-smb-50 text-smb-700 ring-smb-200",
    dotClass: "bg-smb-600",
  },
  large: {
    label: "Large company",
    pluralLabel: "Large companies",
    definition:
      "An established company operating at scale: publicly traded, acquired by a major company, or privately held with a large global workforce. Kept apart from startups so early-stage companies stay easy to find.",
    badgeClass: "bg-large-50 text-large-700 ring-large-200",
    dotClass: "bg-large-600",
  },
  storefront: {
    label: "Store & local",
    pluralLabel: "Stores & local businesses",
    definition:
      "A customer-facing small or medium business you can visit: shops, restaurants, cafés, bakeries, salons and similar places. Always also a small or medium business, never a startup.",
    badgeClass: "bg-store-50 text-store-700 ring-store-200",
    dotClass: "bg-store-600",
  },
} as const;

export type CategoryKey = keyof typeof CATEGORY_INFO;

/** The single visual category for a record: storefront wins over plain SMB. */
export const CATEGORY_COLORS: Record<CategoryKey, string> = {
  startup: "#3B6BFF",
  smb: "#0E9F6E",
  storefront: "#F08C00",
  large: "#7C3AED",
};

export function displayCategory(
  category: CategoryId,
  storefront: boolean,
): CategoryKey {
  if (category === "smb" && storefront) return "storefront";
  return category;
}
