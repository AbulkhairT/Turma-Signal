"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl, { type GeoJSONSource, type MapLayerMouseEvent } from "maplibre-gl";
import { useEffect, useMemo, useRef } from "react";
import type { DirectoryEntry } from "@/lib/directory/view";
import { CATEGORY_COLORS, type MapProps } from "./types";
import { ZoomControls } from "./zoom-controls";

const SOURCE_ID = "businesses";
const US_BOUNDS: [[number, number], [number, number]] = [
  [-125, 24],
  [-66.5, 49.5]
];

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
 * Interactive vector-tile map (MapLibre GL). By default it uses OpenFreeMap tiles, which need no key.
 * If the style cannot load, onFailure switches the page to the built-in SVG map.
 */
export function TileMap({
  entries,
  selection,
  highlightedSlug,
  onSelect,
  insets,
  styleUrl,
  onFailure
}: MapProps & { styleUrl: string; onFailure: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const readyRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const insetsRef = useRef(insets);
  insetsRef.current = insets;

  const data = useMemo(() => toGeoJson(entries), [entries]);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      bounds: US_BOUNDS,
      fitBoundsOptions: { padding: { top: insetsRef.current.top + 20, bottom: insetsRef.current.bottom + 20, left: 20, right: 20 } },
      minZoom: 2,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
    mapRef.current = map;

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
      map.addSource(SOURCE_ID, { type: "geojson", data: dataRef.current, cluster: true, clusterRadius: 44, clusterMaxZoom: 13 });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#0B1324",
          "circle-radius": ["step", ["get", "point_count"], 15, 10, 19, 50, 25],
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": 2.5
        }
      });
      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 12, "text-allow-overlap": true },
        paint: { "text-color": "#FFFFFF" }
      });
      map.addLayer({
        id: "points-selected",
        type: "circle",
        source: SOURCE_ID,
        filter: ["==", ["get", "slug"], ""],
        paint: { "circle-radius": 15, "circle-color": "rgba(31,91,255,0.15)", "circle-stroke-color": "#1F5BFF", "circle-stroke-width": 2 }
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
            "large",
            CATEGORY_COLORS.large,
            CATEGORY_COLORS.smb
          ],
          "circle-radius": 8,
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": 2.5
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
    // The map is created once per style; data, insets and selection are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleUrl]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setPadding({ top: insets.top, bottom: insets.bottom, left: insets.left, right: 0 });
  }, [insets]);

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
      if (point) map.flyTo({ center: [point.lng, point.lat], zoom: Math.max(map.getZoom(), 14) });
    }
  }, [selection, highlightedSlug, entries]);

  return (
    <div
      className="map-shell relative h-full w-full"
      style={{ ["--map-bottom" as string]: `${insets.bottom}px` }}
    >
      <div ref={containerRef} className="h-full w-full" aria-label="Interactive map of business locations" role="region" />
      <ZoomControls
        top={insets.top + 8}
        onZoomIn={() => mapRef.current?.zoomIn()}
        onZoomOut={() => mapRef.current?.zoomOut()}
        onReset={() =>
          mapRef.current?.fitBounds(US_BOUNDS, { padding: { top: 20, bottom: 20, left: 20, right: 20 } })
        }
      />
    </div>
  );
}
