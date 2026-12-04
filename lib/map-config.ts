/**
 * Which basemap the directory uses.
 * - Default: MapLibre with free OpenFreeMap tiles (no key, no account).
 * - NEXT_PUBLIC_MAPBOX_TOKEN set: Mapbox GL with the "Standard" 3D basemap (Mapbox account; free tier, then paid).
 *   Restrict the token to your site's URL in the Mapbox dashboard, since public tokens are visible in the page.
 * - NEXT_PUBLIC_MAP_STYLE_URL: another MapLibre style URL, or "none" for the built-in SVG map only.
 */
export const DEFAULT_MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

export type MapProvider = { kind: "maplibre"; styleUrl: string } | { kind: "mapbox"; token: string };

export function getMapProvider(): MapProvider | null {
  const style = process.env.NEXT_PUBLIC_MAP_STYLE_URL?.trim();
  if (style === "none") return null;
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN?.trim();
  if (token && token.startsWith("pk.")) return { kind: "mapbox", token };
  return { kind: "maplibre", styleUrl: style || DEFAULT_MAP_STYLE_URL };
}
