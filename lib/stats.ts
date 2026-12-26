import { ENTRIES } from "./entries";
import { UN_COUNTRIES } from "./un-countries";
import type { VisitsData } from "./types";

/** row key → set of people who visited it */
export type VisitIndex = Map<string, Set<string>>;

export function indexVisits(data: VisitsData): VisitIndex {
  return new Map(data.entries.map((e) => [e.key, new Set(e.visitedBy)]));
}

/** How many of `people` visited any of `keys`, counting each person once. */
export function visitorsOf(index: VisitIndex, keys: string[], people: string[]): string[] {
  return people.filter((p) => keys.some((k) => index.get(k)?.has(p)));
}

/**
 * Rows visited by the group. With `all`, only rows every one of `people` visited;
 * otherwise rows any of them visited.
 */
export function visitedEntries(index: VisitIndex, people: string[], all = false): string[] {
  if (people.length === 0) return [];
  const out: string[] = [];
  for (const [key, who] of index) {
    const ok = all ? people.every((p) => who.has(p)) : people.some((p) => who.has(p));
    if (ok) out.push(key);
  }
  return out;
}

/** Distinct UN-195 countries a set of rows counts toward. */
export function realCountries(keys: string[]): string[] {
  const set = new Set<string>();
  for (const k of keys) {
    const c = ENTRIES[k]?.country;
    if (c) set.add(c);
  }
  return [...set].sort();
}

export interface Counts {
  centuryClub: number;
  real: number;
}

export function counts(index: VisitIndex, people: string[], all = false): Counts {
  const keys = visitedEntries(index, people, all);
  return { centuryClub: keys.length, real: realCountries(keys).length };
}

/** Rows and UN countries that nobody in `people` has visited. */
export function neverVisited(index: VisitIndex, people: string[]) {
  const visited = new Set(visitedEntries(index, people));
  const entries = [...index.keys()].filter((k) => !visited.has(k));
  const reached = new Set(realCountries([...visited]));
  const countries = Object.keys(UN_COUNTRIES).filter((c) => !reached.has(c));
  return { entries, countries };
}
