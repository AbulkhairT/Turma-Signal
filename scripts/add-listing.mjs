/**
 * Publishes a founder-submitted listing from the JSON block in the listing email.
 *   1. Save the JSON as data/businesses/<slug>.json
 *   2. node scripts/add-listing.mjs data/businesses/<slug>.json
 * Fills in map coordinates (address, else city, else state centre) using OpenStreetMap's geocoder,
 * then run `npm run validate:data` and `node scripts/fetch-logos.mjs`.
 */
import fs from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/add-listing.mjs data/businesses/<slug>.json");
  process.exit(1);
}
const record = JSON.parse(fs.readFileSync(file, "utf8"));

async function geocode(query) {
  const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q: query, format: "json", limit: "1", countrycodes: "us" })}`;
  const response = await fetch(url, { headers: { "User-Agent": "TurmaSignal/1.0 (directory listings)" } });
  const results = await response.json();
  return results[0] ? { lat: Number(results[0].lat), lng: Number(results[0].lon) } : null;
}

for (const location of record.locations) {
  if (typeof location.lat === "number" && typeof location.lng === "number") continue;
  const queries =
    location.precision === "address"
      ? [location.address, `${location.city}, ${location.state}`]
      : location.precision === "city"
        ? [`${location.city}, ${location.state}`]
        : [`${location.state}, USA`];
  let point = null;
  for (const query of queries) {
    point = await geocode(query);
    if (point) break;
    await new Promise((resolve) => setTimeout(resolve, 1100));
  }
  if (!point) {
    console.error(`Could not place "${queries[0]}". Add lat/lng by hand.`);
    process.exit(1);
  }
  location.lat = Math.round(point.lat * 1e5) / 1e5;
  location.lng = Math.round(point.lng * 1e5) / 1e5;
  if (location.precision === "address" && queries[0] !== location.address) location.precision = "city";
}

fs.writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
console.log(`Placed ${record.name}. Next: npm run validate:data && node scripts/fetch-logos.mjs`);
