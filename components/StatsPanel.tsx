"use client";

import { useState } from "react";
import { ENTRIES } from "@/lib/entries";
import { UN_COUNTRIES } from "@/lib/un-countries";
import { counts, neverVisited, type VisitIndex } from "@/lib/stats";

const TOTAL_UN = Object.keys(UN_COUNTRIES).length;

type SortKey = "name" | "centuryClub" | "real";

export default function StatsPanel({
  index,
  people,
  selected,
  colors,
  onFocus,
  onShowOnly,
}: {
  index: VisitIndex;
  people: string[];
  selected: string[];
  colors: Record<string, string> | null;
  onFocus: (keys: string[]) => void;
  onShowOnly: (person: string) => void;
}) {
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "name", desc: false });
  const totalCC = index.size;
  const rows = selected
    .map((p, i) => ({ name: p, order: i, ...counts(index, [p]) }))
    .sort((a, b) => {
      // "name" keeps the spreadsheet's order; numbers sort descending first.
      const d = sort.key === "name" ? a.order - b.order : a[sort.key] - b[sort.key];
      return sort.desc ? -d : d;
    });

  const sortHeader = (k: SortKey, label: string, title: string, right = false) => {
    const on = sort.key === k;
    return (
      <th key={k} className={`py-1 font-normal ${right ? "text-right" : ""}`} aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"}>
        <button
          title={title}
          onClick={() => setSort(on ? { key: k, desc: !sort.desc } : { key: k, desc: k !== "name" })}
          className={`inline-flex items-center gap-0.5 hover:text-ink ${on ? "text-ink" : ""}`}
        >
          {label}
          <span className={`text-[10px] ${on ? "" : "invisible"}`}>{sort.desc ? "▼" : "▲"}</span>
        </button>
      </th>
    );
  };
  const any = counts(index, selected);
  const every = counts(index, selected, true);
  const family = counts(index, people);
  const never = neverVisited(index, people);

  const neverCountries = never.countries
    .map((c) => ({ code: c, name: UN_COUNTRIES[c] }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const neverPlaces = never.entries
    .map((k) => ({ key: k, label: ENTRIES[k].label }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const focusCountry = (code: string) =>
    onFocus(Object.keys(ENTRIES).filter((k) => ENTRIES[k].country === code));

  return (
    <>
      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-2">Counts</h2>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-hairline text-left text-xs text-ink-2">
              {sortHeader("name", "Person", "Sort by family order")}
              {sortHeader("centuryClub", "Century Club", `Travelers' Century Club places (of ${totalCC}) · click to sort`, true)}
              {sortHeader("real", "Countries", `UN members + Vatican & Palestine (of ${TOTAL_UN}) · click to sort`, true)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="group border-b border-hairline/60 hover:bg-page">
                <td className="py-1">
                  {colors && (
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: colors[r.name] }} aria-hidden />
                  )}
                  {r.name}
                  {selected.length > 1 && (
                    <button
                      onClick={() => onShowOnly(r.name)}
                      className="ml-2 text-xs text-accent opacity-0 hover:underline focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      only
                    </button>
                  )}
                </td>
                <td className="py-1 text-right">{r.centuryClub}</td>
                <td className="py-1 text-right">{r.real}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={3} className="py-2 text-ink-2">
                  Pick someone above.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot className="font-medium">
            {selected.length > 1 && (
              <>
                <tr>
                  <td className="pt-2">Any</td>
                  <td className="pt-2 text-right">{any.centuryClub}</td>
                  <td className="pt-2 text-right">{any.real}</td>
                </tr>
                <tr>
                  <td>All</td>
                  <td className="text-right">{every.centuryClub}</td>
                  <td className="text-right">{every.real}</td>
                </tr>
              </>
            )}
            <tr className="text-ink-2">
              <td className="pt-1">Whole family</td>
              <td className="pt-1 text-right">{family.centuryClub}</td>
              <td className="pt-1 text-right">{family.real}</td>
            </tr>
            <tr className="text-xs font-normal text-ink-2">
              <td>Out of</td>
              <td className="text-right">{totalCC}</td>
              <td className="text-right">{TOTAL_UN}</td>
            </tr>
          </tfoot>
        </table>
        <p className="text-xs leading-relaxed text-ink-2">
          <b>Century Club</b> counts every row of the spreadsheet (Alaska, Hawaii and each UAE emirate count
          separately). <b>Countries</b> counts UN members plus Vatican City and Palestine; territories like
          Puerto Rico or Aruba don&apos;t count toward one.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-2">
          Nobody in the family has been to
        </h2>
        <>
            <details className="group text-sm">
              <summary className="cursor-pointer select-none">
                <b className="tabular-nums">{neverCountries.length}</b> of {TOTAL_UN} countries
              </summary>
              <ul className="mt-1 max-h-64 overflow-y-auto columns-2 gap-3 text-xs">
                {neverCountries.map((c) => (
                  <li key={c.code}>
                    <button className="text-left hover:text-accent hover:underline" onClick={() => focusCountry(c.code)}>
                      {c.name}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
            <details className="text-sm">
              <summary className="cursor-pointer select-none">
                <b className="tabular-nums">{neverPlaces.length}</b> of {totalCC} Century Club places
              </summary>
              <ul className="mt-1 max-h-64 overflow-y-auto columns-2 gap-3 text-xs">
                {neverPlaces.map((p) => (
                  <li key={p.key}>
                    <button className="text-left hover:text-accent hover:underline" onClick={() => onFocus([p.key])}>
                      {p.label}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
        </>
      </section>
    </>
  );
}
