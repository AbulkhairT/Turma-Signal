export const site = {
  name: "Turma Signal",
  tagline: "Businesses that newcomers to the US have opened, and the companies abroad that expanded here",
  description:
    "A source-backed map of US startups and small businesses opened by people who came from abroad, and of foreign companies that expanded to the US. Filter by founders' country or language to find companies built by your compatriots.",
  /** The tax and bookkeeping practice run by the same team (shown as a clearly labeled help section). */
  partner: {
    name: "Compass Accounting and Tax",
    url: process.env.NEXT_PUBLIC_PARTNER_URL ?? "https://test-turma.vercel.app/",
    services: [
      "Monthly bookkeeping and financial statements banks and investors ask for",
      "Owner and parent-company transfers, loans and draws kept separate from operating income",
      "Partnership returns (Form 1065) and the owners' personal returns, including 1040-NR and dual-status",
      "Quarterly estimates, so tax bills don't arrive as a surprise"
    ]
  },
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Public inbox for privacy and deletion requests. Leave empty until a real address exists. */
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? ""
};
