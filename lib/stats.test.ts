import { describe, expect, it } from "vitest";
import { counts, indexVisits, neverVisited, visitedEntries, visitorsOf } from "./stats";
import { buildMapGeometry, unplacedEntries } from "./geo";
import { ENTRIES } from "./entries";
import { SHAPES } from "./shapes";
import { UN_COUNTRIES } from "./un-countries";
import realData from "../data/visits.json";
import type { VisitsData } from "./types";

const UAE = Object.keys(ENTRIES).filter((k) => k.startsWith("UAE ~"));

const fixture: VisitsData = {
  people: ["A", "B", "C"],
  entries: [
    ...UAE.map((key) => ({ key, visitedBy: ["A"] })),
    { key: "USA", visitedBy: ["A", "B"] },
    { key: "USA (Alaska)", visitedBy: ["B"] },
    { key: "Puerto Rico", visitedBy: ["C"] },
    { key: "France", visitedBy: ["A", "B"] },
    { key: "Chad", visitedBy: [] },
  ],
  importedAt: "",
  source: "",
};
const idx = indexVisits(fixture);

describe("counts", () => {
  it("all seven emirates are 7 Century Club places but 1 real country", () => {
    const keys = visitedEntries(idx, ["A"]).filter((k) => k.startsWith("UAE"));
    expect(keys).toHaveLength(7);
    expect(counts(indexVisits({ ...fixture, entries: fixture.entries.slice(0, 7) }), ["A"])).toEqual({ centuryClub: 7, real: 1 });
  });

  it("USA + Alaska is 2 CC places, 1 real country", () => {
    expect(counts(idx, ["B"])).toEqual({ centuryClub: 3, real: 2 }); // USA, Alaska, France
    const usOnly = indexVisits({ ...fixture, entries: fixture.entries.filter((e) => e.key.startsWith("USA")) });
    expect(counts(usOnly, ["A", "B"])).toEqual({ centuryClub: 2, real: 1 });
  });

  it("a territory alone counts for Century Club but not as a real country", () => {
    expect(counts(idx, ["C"])).toEqual({ centuryClub: 1, real: 0 });
  });

  it("union vs. all-selected", () => {
    expect(counts(idx, ["A", "B"])).toEqual({ centuryClub: 10, real: 3 });
    expect(visitedEntries(idx, ["A", "B"], true).sort()).toEqual(["France", "USA"]);
    expect(visitorsOf(idx, ["USA", "USA (Alaska)"], ["A", "B", "C"])).toEqual(["A", "B"]);
    expect(counts(idx, [])).toEqual({ centuryClub: 0, real: 0 });
  });

  it("never-visited excludes anything anyone visited", () => {
    const nv = neverVisited(idx, fixture.people);
    expect(nv.entries).toEqual(["Chad"]);
    expect(nv.countries).not.toContain("USA");
    expect(nv.countries).not.toContain("ARE");
    expect(nv.countries).toContain("TCD");
    expect(nv.countries).toHaveLength(195 - 3);
  });
});

describe("mapping data", () => {
  it("has 195 UN countries", () => {
    expect(Object.keys(UN_COUNTRIES)).toHaveLength(195);
  });

  it("every entry's country is a UN-195 code", () => {
    for (const [k, e] of Object.entries(ENTRIES)) {
      if (e.country) expect(UN_COUNTRIES[e.country], k).toBeDefined();
    }
  });

  it("every spreadsheet row is mapped", () => {
    for (const e of (realData as VisitsData).entries) expect(ENTRIES[e.key], e.key).toBeDefined();
  });

  it("shapes reference real rows, each at most once", () => {
    const seen = new Set<string>();
    for (const s of SHAPES) {
      for (const e of s.entries) {
        expect(ENTRIES[e], e).toBeDefined();
        expect(seen.has(e), `${e} in two shapes`).toBe(false);
        seen.add(e);
      }
      if (s.entries.length > 1) for (const e of s.entries) expect(ENTRIES[e].point, `${e} shares an outline`).toBeDefined();
    }
  });

  it("every row is visible on the map", () => {
    expect(unplacedEntries(buildMapGeometry())).toEqual([]);
  });
});

describe("compare colors", async () => {
  const { assignSlots, COMPARE_MAX } = await import("./colors");
  it("people keep their color while the other person changes", () => {
    let s = assignSlots({}, ["A", "B"]);
    expect(s).toEqual({ A: 0, B: 1 });
    s = assignSlots(s, ["B"]); // A leaves: B stays red
    expect(s).toEqual({ B: 1 });
    s = assignSlots(s, ["B", "C"]); // C takes the free color
    expect(s).toEqual({ B: 1, C: 0 });
  });
  it("narrowing from everyone leaves only slots that have colors", () => {
    const all = assignSlots({}, ["A", "B", "C", "D", "E", "F"]);
    const s = assignSlots(all, ["E", "F"]);
    expect(Math.max(...Object.values(s))).toBeLessThan(COMPARE_MAX);
    expect(new Set(Object.values(s)).size).toBe(2);
  });
});
