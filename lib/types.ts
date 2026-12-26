/** [west, south, east, north] in degrees. */
export type BBox = [number, number, number, number];

/** How one spreadsheet row is interpreted. Keyed by the raw (untrimmed-safe) row name. */
export interface EntryInfo {
  /** Clean display name. */
  label: string;
  /** ISO3 of the UN-195 country this row counts toward, or null (territory, disputed, Antarctica…). */
  country: string | null;
  /** Where to draw a dot when the row has no outline of its own (or shares one). [lon, lat] */
  point?: [number, number];
}

/** A map outline: all or part of a world-atlas feature, shaded from one or more rows. */
export interface ShapeDef {
  /** world-atlas `properties.name` of the source feature. */
  feature: string;
  /** Take only the feature's polygons whose centroid falls in one of these boxes. Omit for "the rest". */
  bbox?: BBox[];
  /** Spreadsheet row keys this outline represents. */
  entries: string[];
}

/** The generated data file (data/visits.json). */
export interface VisitsData {
  people: string[];
  entries: { key: string; visitedBy: string[] }[];
  importedAt: string;
  source: string;
}
