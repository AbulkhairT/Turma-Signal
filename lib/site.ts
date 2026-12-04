export const site = {
  name: "Turma Signal",
  tagline: "Founders and owners from post-Soviet countries, across the United States",
  description:
    "A growing, source-backed directory and map of US startups and businesses founded or owned by people from Kazakhstan, Uzbekistan, Ukraine and the other former Soviet republics.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Public inbox for privacy and deletion requests. Leave empty until a real address exists. */
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? ""
};
