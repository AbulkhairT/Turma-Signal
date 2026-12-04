"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl, {
  type GeoJSONSource,
  type MapLayerMouseEvent,
} from "maplibre-gl";
import { useEffect, useMemo, useRef } from "react";
import type { DirectoryEntry } from "@/lib/directory/view";
import type { MapProvider } from "@/lib/map-config";
import { useTheme, type Theme } from "@/lib/use-theme";
import { CATEGORY_COLORS, type MapProps } from "./types";
import { ZoomControls } from "./zoom-controls";

/*
 * One component, two renderers. MapLibre with OpenFreeMap tiles is the default and needs no account.
 * With NEXT_PUBLIC_MAPBOX_TOKEN set, the same layers run on Mapbox GL and its "Standard" 3D basemap.
 * Their APIs match for everything used here except where `isMapbox` branches.
 */

const SOURCE_ID = "businesses";
/** Home view: the contiguous United States, fitted to the screen. */
const US_BOUNDS: [[number, number], [number, number]] = [
  [-124.8, 24.4],
  [-66.9, 49.4],
];
const CLUSTER_MAX_ZOOM = 16;
const TILE = 40;
const RATIO = 2;

/* ---------- Basemap themes (OpenFreeMap "positron" layer ids) ---------- */

type Palette = {
  land: string;
  water: [string, string, string];
  waterway: string;
  park: string;
  wood: string;
  residential: string;
  ice: string;
  building: string;
  buildingLine: string;
  road: string;
  roadCasing: string;
  motorway: string;
  motorwayCasing: string;
  boundary: string;
  waterLabel: string;
  placeLabel: string;
  regionLabel: string;
  labelHalo: string;
  extrusion: [string, string, string];
  sky: Record<string, unknown>;
  cluster: string;
  clusterStroke: string;
  markerText: string;
  markerHalo: string;
};

const PALETTES: Record<Theme, Palette> = {
  light: {
    land: "#F7F6F2",
    water: ["#AFC8F0", "#BCD2F3", "#C9DCF6"],
    waterway: "#B5CDF1",
    park: "#DCEFD8",
    wood: "#E2EEDB",
    residential: "#F0EEE9",
    ice: "#FFFFFF",
    building: "#EAE7E1",
    buildingLine: "#DCD8D0",
    road: "#FFFFFF",
    roadCasing: "#E4E0D8",
    motorway: "#FDE4BD",
    motorwayCasing: "#ECC995",
    boundary: "#A3A8C3",
    waterLabel: "#4D6FB3",
    placeLabel: "#1D2133",
    regionLabel: "#5C6380",
    labelHalo: "#FFFFFF",
    extrusion: ["#F2EFE9", "#E6E8F5", "#D2D7F2"],
    sky: {
      "sky-color": "#DDE3FA",
      "horizon-color": "#F4F6FE",
      "fog-color": "#F4F6FE",
      "sky-horizon-blend": 0.6,
      "horizon-fog-blend": 0.6,
      "fog-ground-blend": 0.9,
    },
    cluster: "#1E2240",
    clusterStroke: "#FFFFFF",
    markerText: "#141729",
    markerHalo: "#FFFFFF",
  },
  dark: {
    land: "#1A1F36",
    water: ["#060814", "#080B1A", "#0A0E20"],
    waterway: "#18213F",
    park: "#16241F",
    wood: "#172520",
    residential: "#1D2239",
    ice: "#1E2338",
    building: "#20253C",
    buildingLine: "#2A3050",
    road: "#262C47",
    roadCasing: "#1B2036",
    motorway: "#4A3E2B",
    motorwayCasing: "#2E2A26",
    boundary: "#6C76A8",
    waterLabel: "#7C8FD4",
    placeLabel: "#E3E6F5",
    regionLabel: "#959CC0",
    labelHalo: "#0B0E1C",
    extrusion: ["#232843", "#2B3157", "#3A3F78"],
    sky: {
      "sky-color": "#0B0E22",
      "horizon-color": "#2A2F6B",
      "fog-color": "#14183A",
      "sky-horizon-blend": 0.5,
      "horizon-fog-blend": 0.5,
      "fog-ground-blend": 0.9,
    },
    cluster: "#818CF8",
    clusterStroke: "#0B0E1C",
    markerText: "#EEF0FA",
    markerHalo: "#0B0E1C",
  },
};

function applyBasemapTheme(map: maplibregl.Map, palette: Palette) {
  const set = (id: string, property: string, value: unknown) => {
    if (map.getLayer(id)) map.setPaintProperty(id, property, value);
  };
  set("background", "background-color", palette.land);
  set("water", "fill-color", [
    "interpolate",
    ["linear"],
    ["zoom"],
    0,
    palette.water[0],
    6,
    palette.water[1],
    12,
    palette.water[2],
  ]);
  set("waterway", "line-color", palette.waterway);
  set("park", "fill-color", palette.park);
  set("landcover_wood", "fill-color", palette.wood);
  set("landuse_residential", "fill-color", palette.residential);
  set("landcover_glacier", "fill-color", palette.ice);
  set("landcover_ice_shelf", "fill-color", palette.ice);
  set("building", "fill-color", palette.building);
  set("building", "fill-outline-color", palette.buildingLine);
  set("road_area_pier", "fill-color", palette.land);
  set("road_pier", "line-color", palette.land);
  for (const id of [
    "highway_minor",
    "highway_path",
    "tunnel_motorway_inner",
    "highway_major_inner",
    "aeroway-runway",
    "aeroway-area",
  ])
    set(id, id === "aeroway-area" ? "fill-color" : "line-color", palette.road);
  for (const id of [
    "highway_major_casing",
    "tunnel_motorway_casing",
    "aeroway-runway-casing",
    "aeroway-taxiway",
  ])
    set(id, "line-color", palette.roadCasing);
  set("highway_major_subtle", "line-color", palette.roadCasing);
  for (const id of [
    "highway_motorway_casing",
    "highway_motorway_bridge_casing",
  ])
    set(id, "line-color", palette.motorwayCasing);
  for (const id of ["highway_motorway_inner", "highway_motorway_bridge_inner"])
    set(id, "line-color", [
      "interpolate",
      ["linear"],
      ["zoom"],
      5.8,
      palette.motorwayCasing,
      6,
      palette.motorway,
    ]);
  set("highway_motorway_subtle", "line-color", palette.motorwayCasing);
  for (const id of ["railway", "railway_transit", "railway_service"])
    set(id, "line-color", palette.roadCasing);
  for (const id of [
    "railway_dashline",
    "railway_transit_dashline",
    "railway_service_dashline",
  ])
    set(id, "line-color", palette.land);
  for (const id of ["boundary_2", "boundary_3", "boundary_disputed"])
    set(id, "line-color", palette.boundary);
  for (const id of [
    "water_name_point_label",
    "water_name_line_label",
    "waterway_line_label",
  ]) {
    set(id, "text-color", palette.waterLabel);
    set(id, "text-halo-color", palette.labelHalo);
  }
  for (const id of [
    "label_city",
    "label_city_capital",
    "label_town",
    "label_village",
    "label_other",
    "airport",
    "highway-name-minor",
    "highway-name-major",
    "highway-name-path",
  ]) {
    set(
      id,
      "text-color",
      id.startsWith("highway") ? palette.regionLabel : palette.placeLabel,
    );
    set(id, "text-halo-color", palette.labelHalo);
  }
  for (const id of [
    "label_country_1",
    "label_country_2",
    "label_country_3",
    "label_state",
  ]) {
    set(id, "text-color", palette.regionLabel);
    set(id, "text-halo-color", palette.labelHalo);
  }

  if (map.getSource("openmaptiles") && !map.getLayer("buildings-3d")) {
    map.addLayer(
      {
        id: "buildings-3d",
        type: "fill-extrusion",
        source: "openmaptiles",
        "source-layer": "building",
        minzoom: 15,
        paint: {
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 8],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            14.5,
            0,
            15.5,
            0.75,
          ],
        },
      },
      map.getLayer("waterway_line_label") ? "waterway_line_label" : undefined,
    );
  }
  set("buildings-3d", "fill-extrusion-color", [
    "interpolate",
    ["linear"],
    ["coalesce", ["get", "render_height"], 8],
    0,
    palette.extrusion[0],
    60,
    palette.extrusion[1],
    200,
    palette.extrusion[2],
  ]);
}

/* ---------- Marker images ---------- */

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

function drawFace(
  context: CanvasRenderingContext2D,
  entry: DirectoryEntry,
  logo: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
) {
  const color = CATEGORY_COLORS[entry.displayCategory];
  const radius = size * 0.26;
  context.save();
  context.shadowColor = "rgba(10,12,30,0.32)";
  context.shadowBlur = 4 * RATIO;
  context.shadowOffsetY = 1.5 * RATIO;
  roundedRect(context, x, y, size, radius);
  context.fillStyle = logo ? "#FFFFFF" : color;
  context.fill();
  context.restore();

  if (logo) {
    const inner = size * 0.64;
    context.save();
    roundedRect(context, x, y, size, radius);
    context.clip();
    context.drawImage(
      logo,
      x + (size - inner) / 2,
      y + (size - inner) / 2,
      inner,
      inner,
    );
    context.restore();
  } else {
    context.fillStyle = "#FFFFFF";
    context.font = `700 ${size * 0.37}px Inter, system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(initials(entry.name), x + size / 2, y + size / 2 + RATIO);
  }
  context.lineWidth = 2.5 * RATIO;
  context.strokeStyle = color;
  roundedRect(context, x + RATIO, y + RATIO, size - 2 * RATIO, radius - RATIO);
  context.stroke();
}

/**
 * One company: its logo tile. Several at one address: up to three tiles fanned out with a count badge,
 * so a shared building reads as a stack instead of a bare number.
 */
function drawPin(
  group: DirectoryEntry[],
  logos: Map<string, HTMLImageElement>,
): ImageData {
  const size = TILE * RATIO;
  const pad = 6 * RATIO;
  const shown = group.slice(0, 3);
  const step = 9 * RATIO;
  const width =
    size +
    pad * 2 +
    step * (shown.length - 1) +
    (group.length > 1 ? 10 * RATIO : 0);
  const height = size + pad * 2 + (group.length > 1 ? 6 * RATIO : 0);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const top = group.length > 1 ? pad + 6 * RATIO : pad;

  // Back to front: the first company ends on top.
  for (let index = shown.length - 1; index >= 0; index -= 1) {
    const entry = shown[index]!;
    drawFace(
      context,
      entry,
      logos.get(entry.slug) ?? null,
      pad + step * index,
      top - (index > 0 ? 2 * RATIO : 0),
      size,
    );
  }

  if (group.length > 1) {
    const badge = 11 * RATIO;
    const cx = width - badge;
    const cy = badge;
    context.beginPath();
    context.arc(cx, cy, badge - RATIO, 0, Math.PI * 2);
    const gradient = context.createLinearGradient(
      cx - badge,
      cy - badge,
      cx + badge,
      cy + badge,
    );
    gradient.addColorStop(0, "#6366F1");
    gradient.addColorStop(1, "#EC4899");
    context.fillStyle = gradient;
    context.fill();
    context.lineWidth = 2 * RATIO;
    context.strokeStyle = "#FFFFFF";
    context.stroke();
    context.fillStyle = "#FFFFFF";
    context.font = `700 ${11 * RATIO}px Inter, system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(group.length), cx, cy + RATIO * 0.5);
  }
  return context.getImageData(0, 0, width, height);
}

/* ---------- Data ---------- */

type Groups = Map<string, DirectoryEntry[]>;

/** Businesses at the same coordinates share one feature (and one stacked pin). */
function buildGroups(entries: DirectoryEntry[]): {
  groups: Groups;
  data: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const byPlace = new Map<
    string,
    { lng: number; lat: number; place: string; entries: DirectoryEntry[] }
  >();
  for (const entry of entries) {
    for (const point of entry.points) {
      const key = `${point.lng.toFixed(5)},${point.lat.toFixed(5)}`;
      const slot = byPlace.get(key) ?? {
        lng: point.lng,
        lat: point.lat,
        place: `${point.city}, ${point.state}`,
        entries: [],
      };
      if (!slot.entries.includes(entry)) slot.entries.push(entry);
      byPlace.set(key, slot);
    }
  }
  const groups: Groups = new Map();
  const features = Array.from(byPlace.values()).map((slot) => {
    const pinId = `pin:${slot.entries.map((entry) => entry.slug).join(",")}`;
    groups.set(pinId, slot.entries);
    const first = slot.entries[0]!;
    return {
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [slot.lng, slot.lat] },
      properties: {
        pin: pinId,
        slug: first.slug,
        slugs: `|${slot.entries.map((entry) => entry.slug).join("|")}|`,
        count: slot.entries.length,
        name:
          slot.entries.length > 1
            ? `${first.name} +${slot.entries.length - 1}`
            : first.name,
        category: first.displayCategory,
        place: slot.place,
      },
    };
  });
  return { groups, data: { type: "FeatureCollection", features } };
}

async function clusterZoom(
  source: GeoJSONSource,
  clusterId: number,
): Promise<number> {
  const result = (
    source.getClusterExpansionZoom as unknown as (
      id: number,
      cb?: (e: unknown, z: number) => void,
    ) => unknown
  )(clusterId, undefined);
  if (result && typeof (result as Promise<number>).then === "function")
    return result as Promise<number>;
  return new Promise((resolve, reject) =>
    (
      source.getClusterExpansionZoom as unknown as (
        id: number,
        cb: (e: unknown, z: number) => void,
      ) => void
    )(clusterId, (error, zoom) => (error ? reject(error) : resolve(zoom))),
  );
}

async function clusterLeaves(
  source: GeoJSONSource,
  clusterId: number,
): Promise<GeoJSON.Feature[]> {
  const call = source.getClusterLeaves as unknown as (
    ...args: unknown[]
  ) => unknown;
  try {
    const result = call.call(source, clusterId, 200, 0);
    if (
      result &&
      typeof (result as Promise<GeoJSON.Feature[]>).then === "function"
    )
      return await (result as Promise<GeoJSON.Feature[]>);
  } catch {
    // Mapbox GL needs a callback; fall through.
  }
  return new Promise((resolve, reject) =>
    call.call(
      source,
      clusterId,
      200,
      0,
      (error: unknown, features: GeoJSON.Feature[]) =>
        error ? reject(error) : resolve(features),
    ),
  );
}

/* ---------- Component ---------- */

export function TileMap({
  entries,
  selection,
  highlightedSlug,
  onSelect,
  insets,
  provider,
  onFailure,
}: MapProps & { provider: MapProvider; onFailure: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const readyRef = useRef(false);
  const theme = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const providerKey =
    provider.kind === "mapbox"
      ? `mapbox:${provider.token}`
      : `maplibre:${provider.styleUrl}`;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const { groups, data } = useMemo(() => buildGroups(entries), [entries]);
  const groupsRef = useRef(groups);
  groupsRef.current = groups;
  const dataRef = useRef(data);
  dataRef.current = data;
  const logosRef = useRef(new Map<string, HTMLImageElement>());
  const previousSelectionRef = useRef(selection);
  const insetsRef = useRef(insets);
  insetsRef.current = insets;
  const homePadding = () => {
    const { top, bottom } = insetsRef.current;
    return { top: top + 24, bottom: bottom + 24, left: 32, right: 32 };
  };
  // The map's own padding already keeps the floating bars clear, so only a small margin is added here.
  const goHome = (map: maplibregl.Map) =>
    map.fitBounds(US_BOUNDS, {
      padding: { top: 24, bottom: 24, left: 32, right: 32 },
      pitch: 0,
      bearing: 0,
      duration: 1200,
    } as maplibregl.FitBoundsOptions);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let map: maplibregl.Map | null = null;
    let loaded = false;
    const failTimer = window.setTimeout(() => {
      if (!loaded) onFailure();
    }, 15_000);

    const font =
      provider.kind === "mapbox"
        ? ["DIN Pro Bold", "Arial Unicode MS Bold"]
        : ["Noto Sans Bold"];

    const applyTheme = (target: maplibregl.Map, mode: Theme) => {
      const palette = PALETTES[mode];
      if (provider.kind === "mapbox") {
        const mb = target as unknown as {
          setConfigProperty: (i: string, k: string, v: unknown) => void;
        };
        mb.setConfigProperty(
          "basemap",
          "lightPreset",
          mode === "dark" ? "night" : "day",
        );
      } else {
        applyBasemapTheme(target, palette);
        target.setSky({
          ...palette.sky,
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
        } as maplibregl.SkySpecification);
      }
      if (target.getLayer("clusters")) {
        target.setPaintProperty("clusters", "circle-color", palette.cluster);
        target.setPaintProperty(
          "clusters",
          "circle-stroke-color",
          palette.clusterStroke,
        );
        target.setPaintProperty(
          "cluster-count",
          "text-color",
          mode === "dark" ? "#0B0E1C" : "#FFFFFF",
        );
        target.setPaintProperty("points", "text-color", palette.markerText);
        target.setPaintProperty(
          "points",
          "text-halo-color",
          palette.markerHalo,
        );
      }
    };

    const imageFor = (target: maplibregl.Map, id: string) => {
      const group = groupsRef.current.get(id);
      if (!group || target.hasImage(id)) return;
      target.addImage(id, drawPin(group, logosRef.current), {
        pixelRatio: RATIO,
      });
      const missing = group
        .slice(0, 3)
        .filter((entry) => entry.logo && !logosRef.current.has(entry.slug));
      if (missing.length === 0) return;
      let pending = missing.length;
      for (const entry of missing) {
        const image = new Image();
        const done = () => {
          pending -= 1;
          if (
            pending === 0 &&
            mapRef.current === target &&
            target.hasImage(id)
          ) {
            target.updateImage(id, drawPin(group, logosRef.current));
          }
        };
        image.onload = () => {
          logosRef.current.set(entry.slug, image);
          done();
        };
        image.onerror = done;
        image.src = entry.logo!;
      }
    };

    const setup = (target: maplibregl.Map) => {
      loaded = true;
      window.clearTimeout(failTimer);
      if (provider.kind === "maplibre") {
        target.setProjection({ type: "globe" });
        target.setLight({
          anchor: "viewport",
          color: "#FFFFFF",
          intensity: 0.3,
          position: [1.2, 210, 40],
        });
      }

      target.addSource(SOURCE_ID, {
        type: "geojson",
        data: dataRef.current,
        cluster: true,
        clusterRadius: 50,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
        clusterProperties: { companies: ["+", ["get", "count"]] },
      });
      target.addLayer({
        id: "clusters-halo",
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#8B5CF6",
          "circle-opacity": 0.22,
          "circle-radius": ["step", ["get", "companies"], 24, 10, 30, 40, 38],
          "circle-blur": 0.5,
        },
      });
      target.addLayer({
        id: "clusters",
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-radius": ["step", ["get", "companies"], 16, 10, 20, 40, 26],
          "circle-stroke-width": 2.5,
        },
      });
      target.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["to-string", ["get", "companies"]],
          "text-font": font,
          "text-size": 13,
          "text-allow-overlap": true,
        },
      });
      target.addLayer({
        id: "points-selected",
        type: "circle",
        source: SOURCE_ID,
        filter: ["==", ["get", "slug"], "__none__"],
        paint: {
          "circle-radius": 34,
          "circle-color": "rgba(139,92,246,0.18)",
          "circle-stroke-color": "#8B5CF6",
          "circle-stroke-width": 2,
          "circle-blur": 0.1,
        },
      });
      target.addLayer({
        id: "points",
        type: "symbol",
        source: SOURCE_ID,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": ["get", "pin"],
          "icon-size": ["interpolate", ["linear"], ["zoom"], 3, 0.82, 9, 1],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "text-field": ["step", ["zoom"], "", 5, ["get", "name"]],
          "text-font": font,
          "text-size": 12,
          "text-anchor": "top",
          "text-offset": [0, 2.1],
          "text-max-width": 10,
          "text-optional": true,
        },
        paint: { "text-halo-width": 1.6 },
      });
      applyTheme(target, themeRef.current);
      readyRef.current = true;

      target.on("click", "points", (event: MapLayerMouseEvent) => {
        const properties = event.features?.[0]?.properties;
        if (!properties) return;
        const slugs = String(properties.slugs).split("|").filter(Boolean);
        if (slugs.length > 1)
          onSelectRef.current({
            type: "group",
            slugs,
            label: String(properties.place),
          });
        else onSelectRef.current({ type: "business", slug: slugs[0]! });
      });

      target.on("click", "clusters", async (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const clusterId = feature.properties?.cluster_id as number;
        const source = target.getSource(SOURCE_ID) as GeoJSONSource;
        const center = (feature.geometry as GeoJSON.Point).coordinates as [
          number,
          number,
        ];
        const expansionZoom = await clusterZoom(source, clusterId);
        if (
          expansionZoom <= CLUSTER_MAX_ZOOM &&
          target.getZoom() < CLUSTER_MAX_ZOOM
        ) {
          target.easeTo({ center, zoom: expansionZoom + 0.3, duration: 700 });
          return;
        }
        const leaves = await clusterLeaves(source, clusterId);
        const slugs = Array.from(
          new Set(
            leaves.flatMap((leaf) =>
              String(leaf.properties?.slugs ?? "")
                .split("|")
                .filter(Boolean),
            ),
          ),
        );
        onSelectRef.current({
          type: "group",
          slugs,
          label: String(leaves[0]?.properties?.place ?? "this area"),
        });
      });

      target.on("click", (event) => {
        const hits = target.queryRenderedFeatures(event.point, {
          layers: ["points", "clusters"],
        });
        if (hits.length === 0) onSelectRef.current(null);
      });
      for (const layer of ["points", "clusters"]) {
        target.on(
          "mouseenter",
          layer,
          () => (target.getCanvas().style.cursor = "pointer"),
        );
        target.on(
          "mouseleave",
          layer,
          () => (target.getCanvas().style.cursor = ""),
        );
      }
    };

    const start = async () => {
      if (provider.kind === "mapbox") {
        const [{ default: mapboxgl }] = await Promise.all([
          import("mapbox-gl"),
          import("mapbox-gl/dist/mapbox-gl.css"),
        ]);
        if (cancelled) return;
        mapboxgl.accessToken = provider.token;
        const instance = new mapboxgl.Map({
          container,
          style: "mapbox://styles/mapbox/standard",
          config: {
            basemap: {
              lightPreset: themeRef.current === "dark" ? "night" : "day",
              showPointOfInterestLabels: false,
              showTransitLabels: false,
            },
          },
          projection: "globe",
          bounds: US_BOUNDS,
          fitBoundsOptions: { padding: homePadding() },
          maxZoom: 18,
          minZoom: 1,
          attributionControl: false,
        });
        instance.addControl(
          new mapboxgl.AttributionControl({ compact: true }),
          "bottom-left",
        );
        map = instance as unknown as maplibregl.Map;
      } else {
        map = new maplibregl.Map({
          container,
          style: provider.styleUrl,
          bounds: US_BOUNDS,
          fitBoundsOptions: { padding: homePadding() },
          maxZoom: 18,
          minZoom: 1,
          maxPitch: 60,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          fadeDuration: 150,
          attributionControl: false,
        });
        map.addControl(
          new maplibregl.AttributionControl({ compact: true }),
          "bottom-left",
        );
      }
      const target = map;
      mapRef.current = target;
      target.on("error", (event: { error?: Error }) => {
        if (!loaded) {
          console.error(
            "[map] basemap failed to load; using the built-in map",
            event.error?.message,
          );
          onFailure();
        }
      });
      target.on("styleimagemissing", (event: { id: string }) => {
        if (event.id.startsWith("pin:")) imageFor(target, event.id);
      });
      target.on("load", () => setup(target));
      (
        target as unknown as { __applyTheme?: (mode: Theme) => void }
      ).__applyTheme = (mode) => applyTheme(target, mode);
    };
    void start();

    return () => {
      cancelled = true;
      window.clearTimeout(failTimer);
      readyRef.current = false;
      map?.remove();
      mapRef.current = null;
    };
    // The map is created once per provider; data, theme, insets and selection are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providerKey]);

  useEffect(() => {
    const map = mapRef.current as
      (maplibregl.Map & { __applyTheme?: (mode: Theme) => void }) | null;
    if (!map || !readyRef.current) return;
    map.__applyTheme?.(theme);
  }, [theme]);

  useEffect(() => {
    mapRef.current?.setPadding({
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
      selection?.type === "business"
        ? selection.slug
        : (highlightedSlug ?? "__none__");
    map.setFilter("points-selected", [
      "all",
      ["!", ["has", "point_count"]],
      ["in", `|${slug}|`, ["get", "slugs"]],
    ]);

    const previous = previousSelectionRef.current;
    previousSelectionRef.current = selection;
    if (!selection && previous && map.getZoom() > 6) {
      goHome(map);
      return;
    }

    if (selection?.type === "business" && selection.focus) {
      const point = entries.find((item) => item.slug === selection.slug)
        ?.points[0];
      if (point) {
        map.flyTo({
          center: [point.lng, point.lat],
          zoom: Math.max(map.getZoom(), CLUSTER_MAX_ZOOM + 0.5),
          pitch: 50,
          speed: 1.4,
        });
      }
    }
    // goHome only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        onReset={() => mapRef.current && goHome(mapRef.current)}
      />
    </div>
  );
}
