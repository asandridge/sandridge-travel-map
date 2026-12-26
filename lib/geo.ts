import { geoCentroid, geoEqualEarth, geoPath, geoGraticule10 } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, MultiPolygon, Polygon, Position } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import { ENTRIES } from "./entries";
import { SHAPES, UNLISTED_UN_FEATURES } from "./shapes";
import type { BBox } from "./types";

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 500;

export interface MapShape {
  id: string;
  /** Spreadsheet rows this outline represents (empty for unrelated land such as Antarctica). */
  entries: string[];
  /** For UN countries with no spreadsheet row. */
  unCountry?: string;
  d: string;
}

export interface MapDot {
  entry: string;
  x: number;
  y: number;
}

export interface MapGeometry {
  shapes: MapShape[];
  dots: MapDot[];
  sphere: string;
  graticule: string;
}

type PolygonCoords = Position[][];

const inBox = ([lon, lat]: [number, number], [w, s, e, n]: BBox) =>
  lon >= w && lon <= e && lat >= s && lat <= n;

/** Shapes whose projected area (px² at zoom 1) is below this also get a dot so they stay clickable. */
const TINY_AREA = 12;

export function buildMapGeometry(): MapGeometry {
  const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const countries = feature(topo, topo.objects.countries).features as Feature<Polygon | MultiPolygon, { name: string }>[];
  const byName = new Map(countries.map((f) => [f.properties.name, f]));

  const projection = geoEqualEarth().fitExtent(
    [[8, 8], [MAP_WIDTH - 8, MAP_HEIGHT - 8]],
    { type: "Sphere" },
  );
  const path = geoPath(projection).digits(1);

  // Distribute each feature's polygons among its ShapeDefs.
  const polysFor = new Map<number, PolygonCoords[]>();
  const remaining = new Map<string, PolygonCoords[]>();
  for (const f of countries) {
    const g = f.geometry;
    remaining.set(f.properties.name, g.type === "Polygon" ? [g.coordinates] : [...g.coordinates]);
  }
  SHAPES.forEach((def, i) => {
    const pool = remaining.get(def.feature);
    if (!pool) throw new Error(`shapes.ts: no world-atlas feature named "${def.feature}"`);
    if (!def.bbox) return;
    const taken: PolygonCoords[] = [];
    const kept: PolygonCoords[] = [];
    for (const p of pool) {
      const c = geoCentroid({ type: "Polygon", coordinates: p }) as [number, number];
      (def.bbox.some((b) => inBox(c, b)) ? taken : kept).push(p);
    }
    polysFor.set(i, taken);
    remaining.set(def.feature, kept);
  });
  SHAPES.forEach((def, i) => {
    if (!def.bbox) {
      polysFor.set(i, remaining.get(def.feature) ?? []);
      remaining.set(def.feature, []);
    }
  });

  const shapes: MapShape[] = [];
  const dots: MapDot[] = [];
  const project = (lonlat: [number, number]) => {
    const p = projection(lonlat);
    if (!p) throw new Error(`cannot project ${lonlat}`);
    return { x: +p[0].toFixed(2), y: +p[1].toFixed(2) };
  };

  SHAPES.forEach((def, i) => {
    const polys = polysFor.get(i)!;
    if (polys.length === 0) return; // e.g. an island too small for the 50m dataset: the row's dot covers it
    const geo: MultiPolygon = { type: "MultiPolygon", coordinates: polys };
    const d = path(geo);
    if (!d) return;
    shapes.push({ id: `${def.feature}#${i}`, entries: def.entries, d });
    if (def.entries.length === 1 && !ENTRIES[def.entries[0]]?.point && path.area(geo) < TINY_AREA) {
      dots.push({ entry: def.entries[0], ...project(geoCentroid(geo) as [number, number]) });
    }
  });

  // Unassigned land (Antarctica, leftovers): drawn neutral.
  for (const [name, polys] of remaining) {
    if (polys.length === 0) continue;
    const d = path({ type: "MultiPolygon", coordinates: polys });
    if (d) shapes.push({ id: `${name}#rest`, entries: [], unCountry: UNLISTED_UN_FEATURES[name], d });
  }

  for (const [key, info] of Object.entries(ENTRIES)) {
    if (info.point) dots.push({ entry: key, ...project(info.point) });
  }

  return {
    shapes,
    dots,
    sphere: path({ type: "Sphere" }) ?? "",
    graticule: path(geoGraticule10()) ?? "",
  };
}

/** Rows that would be invisible on the map: no outline with polygons, and no dot. */
export function unplacedEntries(geo: MapGeometry): string[] {
  const placed = new Set<string>();
  geo.shapes.forEach((s) => s.entries.forEach((e) => placed.add(e)));
  geo.dots.forEach((d) => placed.add(d.entry));
  return Object.keys(ENTRIES).filter((k) => !placed.has(k));
}
