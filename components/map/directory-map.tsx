"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { BaseMapPaths } from "@/lib/directory/geo";
import { SvgMap } from "./svg-map";
import type { MapProps } from "./types";

const TileMap = dynamic(() => import("./tile-map").then((module) => module.TileMap), {
  ssr: false,
  loading: () => <MapLoading />
});

function MapLoading() {
  return (
    <div className="grid h-full w-full place-items-center bg-[#E6EBF1] text-sm text-ink-muted" role="status">
      Loading map…
    </div>
  );
}

/** Tile map when a style is available (OpenFreeMap by default); the built-in SVG map otherwise or on failure. */
export function DirectoryMap(props: MapProps & { base: BaseMapPaths; styleUrl: string | null }) {
  const [tilesFailed, setTilesFailed] = useState(false);
  const { base, styleUrl, ...mapProps } = props;

  if (styleUrl && !tilesFailed) {
    return <TileMap {...mapProps} styleUrl={styleUrl} onFailure={() => setTilesFailed(true)} />;
  }
  return <SvgMap {...mapProps} base={base} />;
}
