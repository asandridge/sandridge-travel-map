"use client";

import { useMemo, useState } from "react";
import { ENTRIES } from "@/lib/entries";
import { UN_COUNTRIES } from "@/lib/un-countries";

interface Option {
  id: string;
  label: string;
  hint: string;
  keys: string[];
}

/** Type-ahead search over countries and Century Club places; picking one zooms the map to it. */
export default function PlaceSearch({ onPick }: { onPick: (keys: string[]) => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  const options = useMemo<Option[]>(() => {
    const byCountry = new Map<string, string[]>();
    for (const [k, e] of Object.entries(ENTRIES)) {
      if (e.country) byCountry.set(e.country, [...(byCountry.get(e.country) ?? []), k]);
    }
    const countries = [...byCountry].map(([code, keys]) => ({
      id: `c:${code}`,
      label: UN_COUNTRIES[code],
      hint: keys.length > 1 ? `Country · ${keys.length} places` : "Country",
      keys,
    }));
    const places = Object.entries(ENTRIES)
      // A row named like its country (e.g. "Brazil") is already covered by the country option.
      .filter(([, e]) => !e.country || e.label !== UN_COUNTRIES[e.country])
      .map(([k, e]) => ({ id: `p:${k}`, label: e.label, hint: e.country ? UN_COUNTRIES[e.country] : "Territory", keys: [k] }));
    return [...countries, ...places];
  }, []);

  const term = q.trim().toLowerCase();
  const matches = term
    ? options
        .filter((o) => o.label.toLowerCase().includes(term))
        .sort((a, b) => +!a.label.toLowerCase().startsWith(term) - +!b.label.toLowerCase().startsWith(term) || a.label.localeCompare(b.label))
        .slice(0, 8)
    : [];

  const pick = (o: Option) => {
    onPick(o.keys);
    setQ("");
    setActive(0);
  };

  return (
    <div className="relative">
      <input
        type="search"
        value={q}
        placeholder="Find a country or place…"
        aria-label="Find a country or place"
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, matches.length - 1));
          else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
          else if (e.key === "Enter" && matches[active]) pick(matches[active]);
          else if (e.key === "Escape") setQ("");
          else return;
          e.preventDefault();
        }}
        className="w-full rounded-lg border border-hairline bg-page px-3 py-2 text-sm placeholder:text-ink-2 focus:border-accent focus:bg-surface focus:outline-none"
      />
      {matches.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-hairline bg-surface py-1 text-sm shadow-lg" role="listbox">
          {matches.map((o, i) => (
            <li key={o.id} role="option" aria-selected={i === active}>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-baseline justify-between gap-2 px-3 py-1.5 text-left ${i === active ? "bg-page" : ""}`}
              >
                <span>{o.label}</span>
                <span className="shrink-0 text-xs text-ink-2">{o.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {term && matches.length === 0 && <p className="mt-1 text-xs text-ink-2">No matches</p>}
    </div>
  );
}
