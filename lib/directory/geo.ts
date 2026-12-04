import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import statesAlbers from "us-atlas/states-albers-10m.json";

/**
 * us-atlas ships "states-albers-10m" already projected with exactly this projection,
 * on a 975 x 610 canvas. Points must use the same projection to line up.
 */
export const MAP_WIDTH = 975;
export const MAP_HEIGHT = 610;
const projection = geoAlbersUsa().scale(1300).translate([487.5, 305]);

export function projectPoint(
  lng: number,
  lat: number,
): [number, number] | null {
  const point = projection([lng, lat]);
  return point
    ? [Math.round(point[0] * 10) / 10, Math.round(point[1] * 10) / 10]
    : null;
}

type StatesTopology = Topology<{
  states: GeometryCollection;
  nation: GeometryCollection;
}>;

/** SVG path data for the base map, computed on the server so the client ships no geometry code. */
export function getBaseMapPaths() {
  const topology = statesAlbers as unknown as StatesTopology;
  const path = geoPath().digits(1);
  const nation = path(feature(topology, topology.objects.nation)) ?? "";
  const borders =
    path(mesh(topology, topology.objects.states, (a, b) => a !== b)) ?? "";
  return { nation, borders, width: MAP_WIDTH, height: MAP_HEIGHT };
}

export type BaseMapPaths = ReturnType<typeof getBaseMapPaths>;
