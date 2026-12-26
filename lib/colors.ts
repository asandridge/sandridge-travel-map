/** Blue sequential ramp, steps 250 → 650 (light → dark). */
const RAMP = ["#84b9f3", "#6aabf1", "#519ced", "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96"];

export const COLORS = {
  land: "#e4e4e4", // places with rows that nobody selected has visited
  inert: "#f0f0f0", // land with no spreadsheet row (Antarctica, uninhabited territories)
  border: "#ffffff",
  ocean: "#ffffff",
  graticule: "#eef2f6",
  ramp: RAMP,
};

/** Fill for a place visited by `n` of `total` selected people (n ≥ 1). */
export function visitedFill(n: number, total: number): string {
  if (total <= 1) return COLORS.ramp[5];
  const f = (n - 1) / (total - 1);
  return RAMP[Math.round(f * (RAMP.length - 1))];
}

/**
 * Compare mode: two people, blue and red, with places they've both been in purple.
 * This purple (not the palette's violet) keeps all three apart under color-blindness simulation.
 */
export const COMPARE_COLORS = ["#257de0", "#ec4647"];
export const COMPARE_BOTH = "#8e44ad";
export const COMPARE_MAX = COMPARE_COLORS.length;

/**
 * Assign each person a stable color slot: people keep their slot while they stay selected,
 * newcomers take the lowest free one. Slots at or past COMPARE_MAX are reassigned when possible.
 */
export function assignSlots(prev: Record<string, number>, people: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  const used = new Set<number>();
  for (const p of people) {
    if (prev[p] !== undefined && prev[p] < COMPARE_MAX && !used.has(prev[p])) {
      out[p] = prev[p];
      used.add(prev[p]);
    }
  }
  for (const p of people) {
    if (out[p] !== undefined) continue;
    let s = 0;
    while (used.has(s)) s++;
    out[p] = s;
    used.add(s);
  }
  return out;
}
