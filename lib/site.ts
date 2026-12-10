export const site = {
  name: "Turma Signal",
  tagline: "Businesses that newcomers to the US have opened, and the companies abroad that expanded here",
  /** Short home-page title (kept under 60 characters for search results). */
  homeTitle: "Turma Signal: Map of Immigrant-Founded US Businesses",
  /** Home-page meta description (120-160 characters). */
  homeDescription:
    "Source-backed map of US startups, small businesses and shops founded by immigrants. Filter by founders' country or language and see verified jobs.",
  description:
    "A source-backed map of US startups and small businesses opened by people who came from abroad, and of foreign companies that expanded to the US. Filter by founders' country or language to find companies built by your compatriots.",
  /** The tax and bookkeeping practice run by the same team (shown as a clearly labeled help section). */
  partner: {
    name: "Compass Accounting and Tax",
    /** Fixed on purpose: an old NEXT_PUBLIC_PARTNER_URL on Vercel pointed at the retired test domain. */
    url: "https://www.compass360.tax/",
    services: [
      "Monthly bookkeeping and financial statements banks and investors ask for",
      "Owner and parent-company transfers, loans and draws kept separate from operating income",
      "Partnership returns (Form 1065) and the owners' personal returns, including 1040-NR and dual-status",
      "Quarterly estimates, so tax bills don't arrive as a surprise"
    ]
  },
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://turma-signal.vercel.app").replace(/\/+$/, ""),
  /** Public inbox for privacy and deletion requests. Leave empty until a real address exists. */
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? ""
};
