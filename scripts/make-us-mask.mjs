/**
 * Writes public/us-mask.geojson: one polygon covering the world with the United States cut out.
 * The map draws it above the basemap so only the US (with its labels) shows. Run once:
 *   node scripts/make-us-mask.mjs
 */
import fs from "node:fs";
import { feature } from "topojson-client";

const topology = JSON.parse(fs.readFileSync("node_modules/us-atlas/states-10m.json", "utf8"));
const nation = feature(topology, topology.objects.nation);
const geometry = nation.features ? nation.features[0].geometry : nation.geometry;
const polygons = geometry.type === "MultiPolygon" ? geometry.coordinates : [geometry.coordinates];
const round = (ring) => ring.map(([lng, lat]) => [Math.round(lng * 1000) / 1000, Math.round(lat * 1000) / 1000]);
// Keep outer rings that sit wholly in the western hemisphere (drops Aleutian slivers past the antimeridian).
const holes = polygons
  .map((polygon) => polygon[0])
  .filter((ring) => ring.every(([lng]) => lng < -60 && lng > -180))
  .map(round);
const world = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
const mask = {
  type: "FeatureCollection",
  features: [{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [world, ...holes] } }]
};
fs.writeFileSync("public/us-mask.geojson", JSON.stringify(mask));
console.log(`US mask written with ${holes.length} land rings.`);
