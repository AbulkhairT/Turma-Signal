/**
 * OpenFreeMap serves free vector tiles with no API key or account, so the full tile map works out of the box.
 * Set NEXT_PUBLIC_MAP_STYLE_URL to use another MapLibre style (MapTiler, Stadia, self-hosted),
 * or to "none" to always use the built-in SVG map.
 */
export const DEFAULT_MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

export function getMapStyleUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_MAP_STYLE_URL?.trim();
  if (configured === "none") return null;
  return configured || DEFAULT_MAP_STYLE_URL;
}
