"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl, {
  type GeoJSONSource,
  type MapLayerMouseEvent,
} from "maplibre-gl";
import { useEffect, useMemo, useRef } from "react";
import type { DirectoryEntry } from "@/lib/directory/view";
import { CATEGORY_COLORS, type MapProps } from "./types";
import { ZoomControls } from "./zoom-controls";

const SOURCE_ID = "businesses";
const US_BOUNDS: [[number, number], [number, number]] = [
  [-125, 24],
  [-66.5, 49.5],
];
/** Panning stops here: the contiguous US, Alaska and Hawaii, with some margin. */
const MAX_BOUNDS: [[number, number], [number, number]] = [
  [-172, 12],
  [-48, 73],
];
const CLUSTER_MAX_ZOOM = 16;
const FONT = ["Noto Sans Bold"];
/** Logo tile size in CSS pixels; drawn at 2x for sharp screens. */
const TILE = 40;
const RATIO = 2;

function initials(name: string): string {
  return name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + size, y, x + size, y + size, radius);
  context.arcTo(x + size, y + size, x, y + size, radius);
  context.arcTo(x, y + size, x, y, radius);
  context.arcTo(x, y, x + size, y, radius);
  context.closePath();
}

/** Draws a marker tile: the logo on white, or initials on the category color, with a colored ring. */
function drawTile(
  entry: DirectoryEntry,
  logo: HTMLImageElement | null,
): ImageData {
  const pad = 4 * RATIO;
  const size = TILE * RATIO;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size + pad * 2;
  const context = canvas.getContext("2d")!;
  const color = CATEGORY_COLORS[entry.displayCategory];

  context.shadowColor = "rgba(11,19,36,0.28)";
  context.shadowBlur = 3 * RATIO;
  context.shadowOffsetY = 1 * RATIO;
  roundedRect(context, pad, pad, size, 10 * RATIO);
  context.fillStyle = logo ? "#FFFFFF" : color;
  context.fill();
  context.shadowColor = "transparent";

  if (logo) {
    const inner = size * 0.64;
    context.save();
    roundedRect(context, pad, pad, size, 10 * RATIO);
    context.clip();
    context.drawImage(
      logo,
      pad + (size - inner) / 2,
      pad + (size - inner) / 2,
      inner,
      inner,
    );
    context.restore();
  } else {
    context.fillStyle = "#FFFFFF";
    context.font = `700 ${15 * RATIO}px Inter, system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      initials(entry.name),
      pad + size / 2,
      pad + size / 2 + RATIO,
    );
  }

  context.lineWidth = 2.5 * RATIO;
  context.strokeStyle = color;
  roundedRect(context, pad + RATIO, pad + RATIO, size - 2 * RATIO, 9 * RATIO);
  context.stroke();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function toGeoJson(
  entries: DirectoryEntry[],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: entries.flatMap((entry) =>
      entry.points.map((point, index) => ({
        type: "Feature" as const,
        id: `${entry.slug}-${index}`,
        geometry: {
          type: "Point" as const,
          coordinates: [point.lng, point.lat],
        },
        properties: {
          slug: entry.slug,
          name: entry.name,
          category: entry.displayCategory,
          place: `${point.city}, ${point.state}`,
        },
      })),
    ),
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
  onFailure,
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
  const entriesRef = useRef(new Map<string, DirectoryEntry>());
  entriesRef.current = new Map(entries.map((entry) => [entry.slug, entry]));

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      bounds: US_BOUNDS,
      maxBounds: MAX_BOUNDS,
      maxZoom: 17,
      renderWorldCopies: false,
      fitBoundsOptions: {
        padding: {
          top: insetsRef.current.top + 20,
          bottom: insetsRef.current.bottom + 20,
          left: 20,
          right: 20,
        },
      },
      minZoom: 2,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      "bottom-left",
    );
    mapRef.current = map;

    let loaded = false;
    const failTimer = window.setTimeout(() => {
      if (!loaded) onFailure();
    }, 12_000);
    map.on("error", (event) => {
      if (!loaded) {
        console.error(
          "[map] tile style failed to load; using the built-in map",
          event.error?.message,
        );
        onFailure();
      }
    });

    // Marker images are drawn on demand, the first time a business's icon is needed.
    map.on("styleimagemissing", (event) => {
      const id = event.id;
      if (!id.startsWith("logo-") || map.hasImage(id)) return;
      const entry = entriesRef.current.get(id.slice(5));
      if (!entry) return;
      map.addImage(id, drawTile(entry, null), { pixelRatio: RATIO });
      if (!entry.logo) return;
      const image = new Image();
      image.onload = () => {
        if (mapRef.current === map && map.hasImage(id))
          map.updateImage(id, drawTile(entry, image));
      };
      image.src = entry.logo;
    });

    map.on("load", () => {
      loaded = true;
      window.clearTimeout(failTimer);

      // Cover everything outside the United States, labels included, so only the US map shows.
      map.addSource("us-mask", { type: "geojson", data: "/us-mask.geojson" });
      map.addLayer({
        id: "us-mask",
        type: "fill",
        source: "us-mask",
        paint: {
          "fill-color": "#E6EBF1",
          // The outline is coarse (1:10m), so it fades out at city zoom where it would hide real streets.
          "fill-opacity": ["interpolate", ["linear"], ["zoom"], 6.5, 1, 8, 0],
        },
      });
      map.addLayer({
        id: "us-outline",
        type: "line",
        source: "us-mask",
        paint: {
          "line-color": "#B8C2D1",
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.8, 8, 1.6],
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 6.5, 1, 8, 0],
        },
      });

      map.addSource(SOURCE_ID, {
        type: "geojson",
        data: dataRef.current,
        cluster: true,
        clusterRadius: 46,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
      });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#0B1324",
          "circle-radius": ["step", ["get", "point_count"], 15, 10, 19, 50, 25],
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": 2.5,
        },
      });
      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": FONT,
          "text-size": 13,
          "text-allow-overlap": true,
        },
        paint: { "text-color": "#FFFFFF" },
      });
      map.addLayer({
        id: "points-selected",
        type: "circle",
        source: SOURCE_ID,
        filter: ["==", ["get", "slug"], ""],
        paint: {
          "circle-radius": 30,
          "circle-color": "rgba(31,91,255,0.16)",
          "circle-stroke-color": "#1F5BFF",
          "circle-stroke-width": 2,
        },
      });
      map.addLayer({
        id: "points",
        type: "symbol",
        source: SOURCE_ID,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": ["concat", "logo-", ["get", "slug"]],
          "icon-size": ["interpolate", ["linear"], ["zoom"], 3, 0.8, 9, 1],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "text-field": ["step", ["zoom"], "", 5, ["get", "name"]],
          "text-font": FONT,
          "text-size": 12,
          "text-anchor": "top",
          "text-offset": [0, 1.9],
          "text-max-width": 9,
          "text-optional": true,
        },
        paint: {
          "text-color": "#0B1324",
          "text-halo-color": "#FFFFFF",
          "text-halo-width": 1.6,
        },
      });
      readyRef.current = true;

      map.on("click", "points", (event: MapLayerMouseEvent) => {
        const slug = event.features?.[0]?.properties?.slug as
          string | undefined;
        if (slug) onSelectRef.current({ type: "business", slug });
      });

      map.on("click", "clusters", async (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const clusterId = feature.properties?.cluster_id as number;
        const source = map.getSource(SOURCE_ID) as GeoJSONSource;
        const center = (feature.geometry as GeoJSON.Point).coordinates as [
          number,
          number,
        ];
        const expansionZoom = await source.getClusterExpansionZoom(clusterId);
        if (
          expansionZoom <= CLUSTER_MAX_ZOOM &&
          map.getZoom() < CLUSTER_MAX_ZOOM
        ) {
          map.easeTo({ center, zoom: expansionZoom });
          return;
        }
        const leaves = await source.getClusterLeaves(clusterId, 100, 0);
        const slugs = Array.from(
          new Set(leaves.map((leaf) => leaf.properties?.slug as string)),
        );
        const place = (leaves[0]?.properties?.place as string) ?? "this area";
        onSelectRef.current({ type: "group", slugs, label: place });
      });

      map.on("click", (event) => {
        const hits = map.queryRenderedFeatures(event.point, {
          layers: ["points", "clusters"],
        });
        if (hits.length === 0) onSelectRef.current(null);
      });

      for (const layer of ["points", "clusters"]) {
        map.on(
          "mouseenter",
          layer,
          () => (map.getCanvas().style.cursor = "pointer"),
        );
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
    map.setPadding({
      top: insets.top,
      bottom: insets.bottom,
      left: insets.left,
      right: 0,
    });
  }, [insets]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    (map.getSource(SOURCE_ID) as GeoJSONSource | undefined)?.setData(data);
  }, [data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const slug =
      selection?.type === "business" ? selection.slug : (highlightedSlug ?? "");
    map.setFilter("points-selected", [
      "all",
      ["!", ["has", "point_count"]],
      ["==", ["get", "slug"], slug],
    ]);

    if (selection?.type === "business" && selection.focus) {
      const entry = entries.find((item) => item.slug === selection.slug);
      const point = entry?.points[0];
      if (point)
        map.flyTo({
          center: [point.lng, point.lat],
          zoom: Math.max(map.getZoom(), CLUSTER_MAX_ZOOM + 1),
        });
    }
  }, [selection, highlightedSlug, entries]);

  return (
    <div
      className="map-shell relative h-full w-full"
      style={{ ["--map-bottom" as string]: `${insets.bottom}px` }}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive map of business locations"
        role="region"
      />
      <ZoomControls
        top={insets.top + 8}
        onZoomIn={() => mapRef.current?.zoomIn()}
        onZoomOut={() => mapRef.current?.zoomOut()}
        onReset={() =>
          mapRef.current?.fitBounds(US_BOUNDS, {
            padding: { top: 20, bottom: 20, left: 20, right: 20 },
          })
        }
      />
    </div>
  );
}
