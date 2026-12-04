/** The 15 states that were Soviet republics until 1991. ISO 3166-1 alpha-2 codes. */
export const COUNTRIES = [
  { code: "AM", name: "Armenia", region: "Caucasus" },
  { code: "AZ", name: "Azerbaijan", region: "Caucasus" },
  { code: "BY", name: "Belarus", region: "Eastern Europe" },
  { code: "EE", name: "Estonia", region: "Baltics" },
  { code: "GE", name: "Georgia", region: "Caucasus" },
  { code: "KZ", name: "Kazakhstan", region: "Central Asia" },
  { code: "KG", name: "Kyrgyzstan", region: "Central Asia" },
  { code: "LV", name: "Latvia", region: "Baltics" },
  { code: "LT", name: "Lithuania", region: "Baltics" },
  { code: "MD", name: "Moldova", region: "Eastern Europe" },
  { code: "RU", name: "Russia", region: "Eastern Europe" },
  { code: "TJ", name: "Tajikistan", region: "Central Asia" },
  { code: "TM", name: "Turkmenistan", region: "Central Asia" },
  { code: "UA", name: "Ukraine", region: "Eastern Europe" },
  { code: "UZ", name: "Uzbekistan", region: "Central Asia" }
] as const;

export type CountryCode = (typeof COUNTRIES)[number]["code"];

export const COUNTRY_CODES = COUNTRIES.map((country) => country.code) as [CountryCode, ...CountryCode[]];

const byCode = new Map<string, string>(COUNTRIES.map((country) => [country.code, country.name]));

export function countryName(code: string): string {
  return byCode.get(code) ?? code;
}

/** Flag emoji from the ISO code (regional indicator symbols). */
export function countryFlag(code: string): string {
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}
