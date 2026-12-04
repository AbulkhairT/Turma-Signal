export const site = {
  name: "Turma Signal",
  tagline: "Immigrant-founded companies across the United States",
  description:
    "A growing, source-backed directory and map of US startups and businesses founded or owned by immigrants, from Almaty and Kyiv to anywhere in the world. Filter by founders' country or language to find companies built by your compatriots.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Public inbox for privacy and deletion requests. Leave empty until a real address exists. */
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? ""
};
