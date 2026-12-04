"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { BaseMapPaths } from "@/lib/directory/geo";
import type { DirectoryEntry } from "@/lib/directory/view";
import { CATEGORY_COLORS, type MapProps } from "./types";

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
export function SvgMap({ entries, selection, highlightedSlug, onSelect, base }: MapProps & { base: BaseMapPaths }) {
  const full: ViewBox = useMemo(() => ({ x: 0, y: 0, w: base.width, h: base.height }), [base.width, base.height]);
  const [view, setView] = useState<ViewBox>(full);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ startX: number; startY: number; view: ViewBox; moved: boolean } | null>(null);

  const zoom = base.width / view.w;
  const unit = view.w / base.width; // map units per base pixel at this zoom

  const markers = useMemo(() => clusterPoints(entries, 16 * unit), [entries, unit]);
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
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#F6F2EB]">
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
        <path d={base.nation} fill="#ECE5DA" stroke="#D3C9BA" strokeWidth={unit * 0.8} />
        <path d={base.borders} fill="none" stroke="#FBF8F3" strokeWidth={unit * 1.1} strokeLinejoin="round" />

        {markers.map((marker) => {
          const single = marker.slugs.length === 1;
          const isSelected = marker.slugs.some((slug) => selectedSlugs.has(slug));
          const isHighlighted = highlightedSlug !== null && marker.slugs.includes(highlightedSlug);
          const color = single ? CATEGORY_COLORS[marker.entries[0]!.displayCategory] : "#1D1B19";
          const radius = (single ? 9 : 12 + Math.min(marker.slugs.length, 20) * 0.5) * unit;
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
                stroke="#1D1B19"
                strokeWidth={2 * unit}
                style={{ opacity: isSelected || isHighlighted ? 1 : undefined }}
              />
              <circle
                cx={marker.x}
                cy={marker.y}
                r={isHighlighted ? radius * 1.2 : radius}
                fill={color}
                stroke="#FFFFFF"
                strokeWidth={2 * unit}
              />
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

      <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-card">
        <MapButton label="Zoom in" onClick={() => zoomBy(2)} disabled={zoom >= MAX_ZOOM}>
          <path d="M8 3v10M3 8h10" />
        </MapButton>
        <MapButton label="Zoom out" onClick={() => zoomBy(0.5)} disabled={zoom <= 1}>
          <path d="M3 8h10" />
        </MapButton>
        <MapButton label="Show whole country" onClick={() => setView(full)} disabled={zoom <= 1}>
          <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
        </MapButton>
      </div>

      <Legend />

      {hiddenCount > 0 && (
        <p className="absolute right-3 top-32 max-w-[11rem] rounded-md bg-white/90 px-2 py-1 text-xs text-ink-muted">
          {hiddenCount} listing{hiddenCount === 1 ? " is" : "s are"} outside this map view; see the list.
        </p>
      )}
    </div>
  );
}

function MapButton({
  label,
  onClick,
  disabled,
  children
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-9 w-9 place-items-center border-b border-line text-ink last:border-b-0 hover:bg-paper disabled:text-ink-muted/40"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

export function Legend({ className = "right-3 bottom-3" }: { className?: string }) {
  const items = [
    { label: "Startup", color: CATEGORY_COLORS.startup },
    { label: "Small & medium business", color: CATEGORY_COLORS.smb },
    { label: "Store & local", color: CATEGORY_COLORS.storefront }
  ];
  return (
    <div className={`pointer-events-none absolute ${className} hidden rounded-lg bg-white/90 px-3 py-2 text-xs shadow-card sm:block`}>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full ring-2 ring-white" style={{ background: item.color }} />
            {item.label}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-ink text-[8px] font-semibold text-white">3</span>
          Several nearby
        </li>
      </ul>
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
