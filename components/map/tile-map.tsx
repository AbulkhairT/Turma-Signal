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
/** Opening view: the globe turned to North America. */
const HOME = { center: [-97, 37.5] as [number, number] };
const homeZoom = (width: number) =>
  width < 640 ? 1.9 : width < 1100 ? 2.6 : 3.1;

/** Recolors the OpenFreeMap "positron" layers into a softer, more colorful light theme. */
function applyTheme(map: maplibregl.Map) {
  const set = (id: string, property: string, value: unknown) => {
    if (map.getLayer(id)) map.setPaintProperty(id, property, value);
  };
  set("background", "background-color", "#F6F5F1");
  set("water", "fill-color", [
    "interpolate",
    ["linear"],
    ["zoom"],
    0,
    "#A9CDEB",
    6,
    "#B9D7F0",
    12,
    "#C6DFF3",
  ]);
  set("waterway", "line-color", "#B4D3EE");
  set("park", "fill-color", "#DDEDD5");
  set("landcover_wood", "fill-color", "#E1EDD9");
  set("landuse_residential", "fill-color", "#F0EEE8");
  set("landcover_glacier", "fill-color", "#FFFFFF");
  set("landcover_ice_shelf", "fill-color", "#FFFFFF");
  set("building", "fill-color", "#E9E6DF");
  set("building", "fill-outline-color", "#DCD8CF");
  for (const id of ["highway_minor", "highway_path", "tunnel_motorway_inner"])
    set(id, "line-color", "#FFFFFF");
  for (const id of ["highway_major_casing", "tunnel_motorway_casing"])
    set(id, "line-color", "#E4E0D7");
  for (const id of [
    "highway_motorway_casing",
    "highway_motorway_bridge_casing",
  ])
    set(id, "line-color", "#EBCB94");
  for (const id of ["highway_motorway_inner", "highway_motorway_bridge_inner"])
    set(id, "line-color", [
      "interpolate",
      ["linear"],
      ["zoom"],
      5.8,
      "hsla(38,80%,80%,0.55)",
      6,
      "#FCE3B4",
    ]);
  set("highway_motorway_subtle", "line-color", "hsla(38,70%,78%,0.6)");
  for (const id of ["boundary_2", "boundary_3", "boundary_disputed"])
    set(id, "line-color", "#9FA9BC");
  for (const id of ["water_name_point_label", "water_name_line_label"])
    set(id, "text-color", "#4C77A8");
  for (const id of [
    "label_city",
    "label_city_capital",
    "label_town",
    "label_village",
  ])
    set(id, "text-color", "#1F2937");
  for (const id of [
    "label_country_1",
    "label_country_2",
    "label_country_3",
    "label_state",
  ])
    set(id, "text-color", "#5B6578");

  // Buildings rise in 3D when zoomed in and tilted.
  if (map.getSource("openmaptiles") && !map.getLayer("buildings-3d")) {
    map.addLayer(
      {
        id: "buildings-3d",
        type: "fill-extrusion",
        source: "openmaptiles",
        "source-layer": "building",
        minzoom: 14.5,
        paint: {
          "fill-extrusion-color": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "render_height"], 8],
            0,
            "#F1EEE8",
            60,
            "#E4E9F2",
            200,
            "#CFDCEE",
          ],
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 8],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            14.5,
            0,
            15.5,
            0.85,
          ],
        },
      },
      map.getLayer("waterway_line_label") ? "waterway_line_label" : undefined,
    );
  }
}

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
      center: HOME.center,
      zoom: homeZoom(containerRef.current.clientWidth),
      maxZoom: 18,
      minZoom: 1,
      maxPitch: 65,
      attributionControl: false,
    });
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

      applyTheme(map);
      map.setLight({
        anchor: "viewport",
        color: "#FFFFFF",
        intensity: 0.3,
        position: [1.2, 210, 40],
      });
      map.setProjection({ type: "globe" });
      map.setSky({
        "sky-color": "#DCEBFA",
        "horizon-color": "#F3F8FD",
        "fog-color": "#F3F8FD",
        "sky-horizon-blend": 0.6,
        "horizon-fog-blend": 0.6,
        "fog-ground-blend": 0.9,
        "atmosphere-blend": [
          "interpolate",
          ["linear"],
          ["zoom"],
          0,
          1,
          5,
          1,
          7,
          0,
        ],
      });

      map.addSource(SOURCE_ID, {
        type: "geojson",
        data: dataRef.current,
        cluster: true,
        clusterRadius: 46,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
      });

      map.addLayer({
        id: "clusters-halo",
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#1F5BFF",
          "circle-opacity": 0.18,
          "circle-radius": ["step", ["get", "point_count"], 22, 10, 27, 50, 34],
          "circle-blur": 0.4,
        },
      });
      map.addLayer({
        id: "clusters",
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#14213D",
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
          zoom: Math.max(map.getZoom(), CLUSTER_MAX_ZOOM + 0.5),
          pitch: 50,
          speed: 1.4,
        });
    }
  }, [selection, highlightedSlug, entries]);

  return (
    <div
      className="map-shell map-space relative h-full w-full"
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
          mapRef.current?.flyTo({
            center: HOME.center,
            zoom: homeZoom(mapRef.current.getContainer().clientWidth),
            pitch: 0,
            bearing: 0,
          })
        }
      />
    </div>
  );
}
