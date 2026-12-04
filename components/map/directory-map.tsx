"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { BaseMapPaths } from "@/lib/directory/geo";
import type { MapProvider } from "@/lib/map-config";
import { SvgMap } from "./svg-map";
import type { MapProps } from "./types";

const TileMap = dynamic(() => import("./tile-map").then((module) => module.TileMap), {
  ssr: false,
  loading: () => <MapLoading />
});

function MapLoading() {
  return (
    <div className="map-space grid h-full w-full place-items-center text-sm text-ink-muted" role="status">
      Loading map…
    </div>
  );
}

/** Tile map when a style is available (OpenFreeMap by default); the built-in SVG map otherwise or on failure. */
export function DirectoryMap(props: MapProps & { base: BaseMapPaths; provider: MapProvider | null }) {
  const [tilesFailed, setTilesFailed] = useState(false);
  const { base, provider, ...mapProps } = props;

  if (provider && !tilesFailed) {
    return <TileMap {...mapProps} provider={provider} onFailure={() => setTilesFailed(true)} />;
  }
  return <SvgMap {...mapProps} base={base} />;
}
