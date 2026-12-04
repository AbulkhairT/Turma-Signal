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
    <div className="grid h-full w-full place-items-center rounded-2xl bg-[#F6F2EB] text-sm text-ink-muted" role="status">
      Loading map…
    </div>
  );
}

/**
 * Uses the tile map when a style URL is configured, otherwise (or if the tiles fail) the built-in SVG map.
 */
export function DirectoryMap(props: MapProps & { base: BaseMapPaths; styleUrl: string | null }) {
  const [tilesFailed, setTilesFailed] = useState(false);
  const { base, styleUrl, ...mapProps } = props;

  if (styleUrl && !tilesFailed) {
    return <TileMap {...mapProps} styleUrl={styleUrl} onFailure={() => setTilesFailed(true)} />;
  }
  return <SvgMap {...mapProps} base={base} />;
}
