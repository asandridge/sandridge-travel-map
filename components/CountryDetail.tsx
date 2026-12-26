"use client";

import { ENTRIES } from "@/lib/entries";
import { UN_COUNTRIES } from "@/lib/un-countries";
import type { VisitIndex } from "@/lib/stats";

/** Rows to show for a clicked place: the place itself plus every other row of the same country. */
function relatedRows(keys: string[]): string[] {
  const countries = new Set(keys.map((k) => ENTRIES[k]?.country).filter(Boolean));
  const out = new Set(keys);
  for (const [k, e] of Object.entries(ENTRIES)) if (e.country && countries.has(e.country)) out.add(k);
  return [...out].sort((a, b) => ENTRIES[a].label.localeCompare(ENTRIES[b].label));
}

export default function CountryDetail({
  keys,
  index,
  people,
  selected,
  colors,
  onClose,
}: {
  keys: string[];
  index: VisitIndex;
  people: string[];
  selected: string[];
  colors: Record<string, string> | null;
  onClose: () => void;
}) {
  const rows = relatedRows(keys);
  const countries = [...new Set(rows.map((k) => ENTRIES[k].country).filter((c): c is string => !!c))];
  const title =
    countries.length === 1 ? UN_COUNTRIES[countries[0]] : keys.map((k) => ENTRIES[k].label).join(", ");
  const anyoneInCountry = countries.length === 1 ? people.filter((p) => rows.some((k) => index.get(k)?.has(p))) : null;

  return (
    <div className="absolute bottom-4 right-4 z-20 flex max-h-[60%] w-[min(420px,calc(100%-2rem))] flex-col rounded-xl border border-hairline bg-surface shadow-lg">
      <div className="flex items-start justify-between gap-2 border-b border-hairline px-4 py-3">
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-xs text-ink-2">
            {countries.length === 1
              ? `Counts as a country · ${anyoneInCountry!.length} of ${people.length} family members have been`
              : countries.length === 0
                ? "Territory or region: counts for the Century Club, not as a country"
                : "Century Club place"}
          </p>
        </div>
        <button onClick={onClose} aria-label="Close" title="Close (Esc)" className="rounded px-2 text-lg leading-none text-ink-2 hover:bg-page hover:text-ink">
          ×
        </button>
      </div>
      <ul className="divide-y divide-hairline overflow-y-auto px-4 text-sm">
        {rows.map((k) => {
          const who = people.filter((p) => index.get(k)?.has(p));
          return (
            <li key={k} className="py-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className={keys.includes(k) ? "font-medium" : ""}>{ENTRIES[k].label}</span>
                <span className="text-xs tabular-nums text-ink-2">{who.length} of {people.length}</span>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {who.length === 0 && <span className="text-xs text-ink-2">No one yet</span>}
                {who.map((p) => (
                  <span
                    key={p}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                      colors?.[p]
                        ? "bg-page font-medium text-ink"
                        : selected.includes(p)
                          ? "bg-accent text-white"
                          : "bg-page text-ink-2"
                    }`}
                  >
                    {colors?.[p] && <span className="h-2 w-2 rounded-full" style={{ background: colors[p] }} aria-hidden />}
                    {p}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
