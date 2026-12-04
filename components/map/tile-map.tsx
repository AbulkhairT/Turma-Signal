"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl, { type GeoJSONSource, type MapLayerMouseEvent } from "maplibre-gl";
import { useEffect, useMemo, useRef } from "react";
import type { DirectoryEntry } from "@/lib/directory/view";
import { Legend } from "./svg-map";
import { CATEGORY_COLORS, type MapProps } from "./types";

const SOURCE_ID = "businesses";

function toGeoJson(entries: DirectoryEntry[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: entries.flatMap((entry) =>
      entry.points.map((point, index) => ({
        type: "Feature" as const,
        id: `${entry.slug}-${index}`,
        geometry: { type: "Point" as const, coordinates: [point.lng, point.lat] },
        properties: { slug: entry.slug, category: entry.displayCategory, place: `${point.city}, ${point.state}` }
      }))
    )
  };
}

/**
 * Interactive tile map, used only when NEXT_PUBLIC_MAP_STYLE_URL points at a MapLibre style
 * (for example MapTiler, Stadia or a self-hosted style). Falls back via onFailure if the style can't load.
 */
export function TileMap({
  entries,
  selection,
  highlightedSlug,
  onSelect,
  styleUrl,
  onFailure
}: MapProps & { styleUrl: string; onFailure: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const readyRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const data = useMemo(() => toGeoJson(entries), [entries]);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      center: [-97.5, 39],
      zoom: 3.2,
      minZoom: 2,
      attributionControl: { compact: true }
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    let loaded = false;
    const failTimer = window.setTimeout(() => {
      if (!loaded) onFailure();
    }, 12_000);
    map.on("error", (event) => {
      if (!loaded) {
        console.error("[map] tile style failed to load; using the built-in map", event.error?.message);
        onFailure();
      }
    });

    map.on("load", () => {
      loaded = true;
      window.clearTimeout(failTimer);
      map.addSource(SOURCE_ID, { type: "geojson", data: dataRef.current, cluster: true, clusterRadius: 42, clusterMaxZoom: 13 });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#1D1B19",
          "circle-radius": ["step", ["get", "point_count"], 14, 10, 18, 50, 24],
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": 2
        }
      });
      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 12 },
        paint: { "text-color": "#FFFFFF" }
      });
      map.addLayer({
        id: "points-selected",
        type: "circle",
        source: SOURCE_ID,
        filter: ["==", ["get", "slug"], ""],
        paint: { "circle-radius": 13, "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#1D1B19", "circle-stroke-width": 2 }
      });
      map.addLayer({
        id: "points",
        type: "circle",
        source: SOURCE_ID,
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": [
            "match",
            ["get", "category"],
            "startup",
            CATEGORY_COLORS.startup,
            "storefront",
            CATEGORY_COLORS.storefront,
            CATEGORY_COLORS.smb
          ],
          "circle-radius": 7,
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": 2
        }
      });
      readyRef.current = true;

      map.on("click", "points", (event: MapLayerMouseEvent) => {
        const slug = event.features?.[0]?.properties?.slug as string | undefined;
        if (slug) onSelectRef.current({ type: "business", slug });
      });

      map.on("click", "clusters", async (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const clusterId = feature.properties?.cluster_id as number;
        const source = map.getSource(SOURCE_ID) as GeoJSONSource;
        const center = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
        const expansionZoom = await source.getClusterExpansionZoom(clusterId);
        if (expansionZoom <= 13 && map.getZoom() < 13) {
          map.easeTo({ center, zoom: expansionZoom });
          return;
        }
        const leaves = await source.getClusterLeaves(clusterId, 100, 0);
        const slugs = Array.from(new Set(leaves.map((leaf) => leaf.properties?.slug as string)));
        const place = (leaves[0]?.properties?.place as string) ?? "this area";
        onSelectRef.current({ type: "group", slugs, label: place });
      });

      map.on("click", (event) => {
        const hits = map.queryRenderedFeatures(event.point, { layers: ["points", "clusters"] });
        if (hits.length === 0) onSelectRef.current(null);
      });

      for (const layer of ["points", "clusters"]) {
        map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
      }
    });

    return () => {
      window.clearTimeout(failTimer);
      readyRef.current = false;
      map.remove();
      mapRef.current = null;
    };
    // The map is created once per style; data and selection updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleUrl]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    (map.getSource(SOURCE_ID) as GeoJSONSource | undefined)?.setData(data);
  }, [data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const slug = selection?.type === "business" ? selection.slug : highlightedSlug ?? "";
    map.setFilter("points-selected", ["all", ["!", ["has", "point_count"]], ["==", ["get", "slug"], slug]]);

    if (selection?.type === "business" && selection.focus) {
      const entry = entries.find((item) => item.slug === selection.slug);
      const point = entry?.points[0];
      if (point) map.flyTo({ center: [point.lng, point.lat], zoom: Math.max(map.getZoom(), 10) });
    }
  }, [selection, highlightedSlug, entries]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl">
      <div ref={containerRef} className="h-full w-full" aria-label="Interactive map of business locations" role="region" />
      <Legend className="left-3 top-3" />
    </div>
  );
}
