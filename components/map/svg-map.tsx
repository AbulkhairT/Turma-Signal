"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { BaseMapPaths } from "@/lib/directory/geo";
import type { DirectoryEntry } from "@/lib/directory/view";
import { CATEGORY_COLORS, type MapProps } from "./types";
import { ZoomControls } from "./zoom-controls";

type ViewBox = { x: number; y: number; w: number; h: number };

type Marker = {
  key: string;
  x: number;
  y: number;
  slugs: string[];
  entries: DirectoryEntry[];
  label: string;
  /** Largest distance between members, in map units. 0 means they share one spot. */
  spread: number;
};

const MAX_ZOOM = 24;

/**
 * Credential-free map: a projected outline of the US drawn as SVG, with clustered markers.
 * Works offline and is fully keyboard accessible. Used whenever no tile style is configured.
 */
export function SvgMap({ entries, selection, highlightedSlug, onSelect, base, insets }: MapProps & { base: BaseMapPaths }) {
  const full: ViewBox = useMemo(() => ({ x: 0, y: 0, w: base.width, h: base.height }), [base.width, base.height]);
  const [view, setView] = useState<ViewBox>(full);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ startX: number; startY: number; view: ViewBox; moved: boolean } | null>(null);

  const zoom = base.width / view.w;
  const unit = view.w / base.width; // map units per base pixel at this zoom

  const markers = useMemo(() => clusterPoints(entries, 30 * unit), [entries, unit]);
  const hiddenCount = entries.filter((entry) => entry.points.every((point) => point.x === null)).length;

  const selectedSlugs = useMemo(() => {
    if (!selection) return new Set<string>();
    return new Set(selection.type === "business" ? [selection.slug] : selection.slugs);
  }, [selection]);

  // When something is picked from the list, bring it into view.
  useEffect(() => {
    if (selection?.type !== "business" || !selection.focus) return;
    const entry = entries.find((item) => item.slug === selection.slug);
    const point = entry?.points.find((item) => item.x !== null);
    if (!point || point.x === null || point.y === null) return;
    setView((current) => {
      const targetZoom = Math.max(base.width / current.w, 3);
      return centeredView(point.x as number, point.y as number, targetZoom, full);
    });
  }, [selection, entries, base.width, full]);

  function zoomBy(factor: number, cx = view.x + view.w / 2, cy = view.y + view.h / 2) {
    const nextZoom = Math.min(MAX_ZOOM, Math.max(1, zoom * factor));
    setView(centeredView(cx, cy, nextZoom, full));
  }

  function onMarkerActivate(marker: Marker) {
    if (marker.slugs.length === 1) {
      onSelect({ type: "business", slug: marker.slugs[0]! });
      return;
    }
    if (marker.spread > 0.5 && zoom < MAX_ZOOM) {
      zoomBy(Math.max(2, Math.min(6, (16 * unit) / Math.max(marker.spread, 0.5))), marker.x, marker.y);
      return;
    }
    onSelect({ type: "group", slugs: marker.slugs, label: marker.label });
  }

  function toMapUnits(dxPx: number, dyPx: number) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return [0, 0];
    const scale = Math.max(view.w / rect.width, view.h / rect.height);
    return [dxPx * scale, dyPx * scale];
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#E6EBF1]" style={{ paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left }}>
      <svg
        ref={svgRef}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        className="h-full w-full touch-none select-none"
        role="group"
        aria-label="Map of the United States with business markers"
        onPointerDown={(event) => {
          if ((event.target as Element).closest("[data-marker]")) return;
          drag.current = { startX: event.clientX, startY: event.clientY, view, moved: false };
          (event.currentTarget as SVGSVGElement).setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const state = drag.current;
          if (!state) return;
          const dx = event.clientX - state.startX;
          const dy = event.clientY - state.startY;
          if (Math.abs(dx) + Math.abs(dy) > 4) state.moved = true;
          if (!state.moved || zoom <= 1) return;
          const [mx, my] = toMapUnits(dx, dy);
          setView(clampView({ ...state.view, x: state.view.x - mx!, y: state.view.y - my! }, full));
        }}
        onPointerUp={(event) => {
          const state = drag.current;
          drag.current = null;
          if (state && !state.moved && !(event.target as Element).closest("[data-marker]")) onSelect(null);
        }}
      >
        <path d={base.nation} fill="#FFFFFF" stroke="#C9D2DE" strokeWidth={unit * 0.8} />
        <path d={base.borders} fill="none" stroke="#DCE2EA" strokeWidth={unit * 0.9} strokeLinejoin="round" />

        {markers.map((marker) => {
          const single = marker.slugs.length === 1;
          const isSelected = marker.slugs.some((slug) => selectedSlugs.has(slug));
          const isHighlighted = highlightedSlug !== null && marker.slugs.includes(highlightedSlug);
          const color = single ? CATEGORY_COLORS[marker.entries[0]!.displayCategory] : "#0B1324";
          const radius = (single ? 17 : 12 + Math.min(marker.slugs.length, 20) * 0.5) * unit;
          const label = single
            ? `${marker.entries[0]!.name}, ${marker.label}`
            : `${marker.slugs.length} businesses near ${marker.label}`;

          return (
            <g
              key={marker.key}
              data-marker
              role="button"
              tabIndex={0}
              aria-label={label}
              aria-pressed={isSelected}
              className="cursor-pointer outline-none [&:focus-visible>circle.focus-ring]:opacity-100"
              onClick={() => onMarkerActivate(marker)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onMarkerActivate(marker);
                }
              }}
            >
              <title>{label}</title>
              <circle
                className="focus-ring opacity-0 transition-opacity"
                cx={marker.x}
                cy={marker.y}
                r={radius + 5 * unit}
                fill="none"
                stroke="#1F5BFF"
                strokeWidth={2 * unit}
                style={{ opacity: isSelected || isHighlighted ? 1 : undefined }}
              />
              {single ? (
                <LogoTile entry={marker.entries[0]!} x={marker.x} y={marker.y} size={(isHighlighted ? 34 : 30) * unit} unit={unit} />
              ) : (
                <circle cx={marker.x} cy={marker.y} r={isHighlighted ? radius * 1.2 : radius} fill={color} stroke="#FFFFFF" strokeWidth={2 * unit} />
              )}
              {!single && (
                <text
                  x={marker.x}
                  y={marker.y}
                  dy="0.35em"
                  textAnchor="middle"
                  fontSize={13 * unit}
                  fontWeight={600}
                  fill="#FFFFFF"
                  pointerEvents="none"
                >
                  {marker.slugs.length}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <ZoomControls
        top={insets.top + 8}
        onZoomIn={() => zoomBy(2)}
        onZoomOut={() => zoomBy(0.5)}
        onReset={() => setView(full)}
        canZoomIn={zoom < MAX_ZOOM}
        canZoomOut={zoom > 1}
      />

      {hiddenCount > 0 && (
        <p className="absolute left-3 rounded-md bg-white/90 px-2 py-1 text-xs text-ink-muted" style={{ top: insets.top + 8 }}>
          {hiddenCount} listing{hiddenCount === 1 ? " is" : "s are"} outside this map view.
        </p>
      )}
    </div>
  );
}

function centeredView(cx: number, cy: number, zoomLevel: number, full: ViewBox): ViewBox {
  const w = full.w / zoomLevel;
  const h = full.h / zoomLevel;
  return clampView({ x: cx - w / 2, y: cy - h / 2, w, h }, full);
}

function clampView(view: ViewBox, full: ViewBox): ViewBox {
  const pad = view.w * 0.15;
  return {
    ...view,
    x: Math.min(Math.max(view.x, full.x - pad), full.x + full.w - view.w + pad),
    y: Math.min(Math.max(view.y, full.y - pad), full.y + full.h - view.h + pad)
  };
}

function clusterPoints(entries: DirectoryEntry[], radius: number): Marker[] {
  type Raw = { x: number; y: number; entry: DirectoryEntry; place: string };
  const raw: Raw[] = [];
  for (const entry of entries) {
    for (const point of entry.points) {
      if (point.x === null || point.y === null) continue;
      raw.push({ x: point.x, y: point.y, entry, place: `${point.city}, ${point.state}` });
    }
  }

  const clusters: { members: Raw[]; x: number; y: number }[] = [];
  for (const point of raw) {
    const hit = clusters.find((cluster) => Math.hypot(cluster.x - point.x, cluster.y - point.y) <= radius);
    if (hit) {
      hit.members.push(point);
      hit.x = hit.members.reduce((sum, member) => sum + member.x, 0) / hit.members.length;
      hit.y = hit.members.reduce((sum, member) => sum + member.y, 0) / hit.members.length;
    } else {
      clusters.push({ members: [point], x: point.x, y: point.y });
    }
  }

  return clusters.map((cluster) => {
    const bySlug = new Map<string, DirectoryEntry>();
    cluster.members.forEach((member) => bySlug.set(member.entry.slug, member.entry));
    const places = Array.from(new Set(cluster.members.map((member) => member.place)));
    let spread = 0;
    for (const a of cluster.members) {
      for (const b of cluster.members) spread = Math.max(spread, Math.hypot(a.x - b.x, a.y - b.y));
    }
    return {
      key: `${Math.round(cluster.x * 10)}:${Math.round(cluster.y * 10)}:${Array.from(bySlug.keys()).join(",")}`,
      x: cluster.x,
      y: cluster.y,
      slugs: Array.from(bySlug.keys()),
      entries: Array.from(bySlug.values()),
      label: places.length === 1 ? places[0]! : `${places[0]} and nearby`,
      spread
    };
  });
}

function LogoTile({ entry, x, y, size, unit }: { entry: DirectoryEntry; x: number; y: number; size: number; unit: number }) {
  const color = CATEGORY_COLORS[entry.displayCategory];
  const half = size / 2;
  const initials = entry.name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
  return (
    <g>
      <rect x={x - half} y={y - half} width={size} height={size} rx={size * 0.25} fill={entry.logo ? "#FFFFFF" : color} stroke={color} strokeWidth={2.2 * unit} />
      {entry.logo ? (
        <image href={entry.logo} x={x - size * 0.32} y={y - size * 0.32} width={size * 0.64} height={size * 0.64} preserveAspectRatio="xMidYMid meet" />
      ) : (
        <text x={x} y={y} dy="0.36em" textAnchor="middle" fontSize={size * 0.38} fontWeight={700} fill="#FFFFFF" pointerEvents="none">
          {initials}
        </text>
      )}
    </g>
  );
}
