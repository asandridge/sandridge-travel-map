"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { VisitsData } from "@/lib/types";
import { indexVisits } from "@/lib/stats";
import { assignSlots, COMPARE_COLORS, COMPARE_MAX } from "@/lib/colors";
import PeoplePicker from "./PeoplePicker";
import PlaceSearch from "./PlaceSearch";
import StatsPanel from "./StatsPanel";
import TravelMap, { type Focus } from "./TravelMap";
import CountryDetail from "./CountryDetail";

const sameKeys = (a: string[], b: string[]) => a.length === b.length && a.every((k) => b.includes(k));

export default function TravelApp({ data }: { data: VisitsData }) {
  const index = useMemo(() => indexVisits(data), [data]);
  const [selected, setSelectedRaw] = useState<string[]>(data.people);
  const [slots, setSlots] = useState<Record<string, number>>(() => assignSlots({}, data.people));
  const [compare, setCompare] = useState(false);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [restored, setRestored] = useState(false);

  // Every selection change also updates the color slots, so a person keeps their compare color.
  const setSelected = (next: string[]) => {
    setSelectedRaw(next);
    setSlots((prev) => assignSlots(prev, next));
  };

  // Keep the selection in spreadsheet order regardless of click order.
  const ordered = useMemo(() => data.people.filter((p) => selected.includes(p)), [data.people, selected]);

  const canCompare = ordered.length <= COMPARE_MAX;
  const colors = useMemo(
    () => (compare && canCompare ? Object.fromEntries(ordered.map((p) => [p, COMPARE_COLORS[slots[p]]])) : null),
    [compare, canCompare, ordered, slots],
  );

  // Restore the selection from the URL (?people=Ted,Kay&compare=1) so refreshes and shared links keep it.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const people = q.get("people");
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of the URL after hydration */
    if (people !== null) {
      const next = people === "" ? [] : people.split(",").filter((p) => data.people.includes(p));
      setSelectedRaw(next);
      setSlots(assignSlots({}, next));
      if (q.get("compare") === "1" && next.length <= COMPARE_MAX) setCompare(true);
    }
    setRestored(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [data.people]);

  useEffect(() => {
    if (!restored) return;
    const q = new URLSearchParams();
    if (ordered.length !== data.people.length) q.set("people", ordered.join(","));
    if (colors) q.set("compare", "1");
    const qs = q.toString().replace(/%2C/g, ",");
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [restored, ordered, colors, data.people.length]);

  // Escape closes the detail panel.
  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFocus(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  const mapRef = useRef<HTMLElement>(null);
  const flyTo = (keys: string[]) => {
    setFocus({ keys, fly: true });
    // On phones the map sits above the search box and lists: bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) mapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    // Desktop: sidebar on the left, map on the right.
    // Phones: the sidebar's two halves become separate blocks (display: contents) so the
    // map can sit between them: title and names, then the map, then search and counts.
    <div className="flex min-h-full flex-col bg-surface lg:h-full lg:flex-row">
      <aside className="contents lg:flex lg:h-full lg:w-[360px] lg:shrink-0 lg:flex-col lg:gap-5 lg:overflow-y-auto lg:border-r lg:border-hairline lg:p-5">
        <div className="order-1 flex flex-col gap-5 p-5 pb-4 lg:p-0">
          <header className="flex items-center gap-2.5">
            {/* Clan Donnachaidh crest badge, the same file as the browser tab icon (app/icon.svg); a plain <img> because the static export can't optimize images. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icon.svg`} alt="Clan Donnachaidh crest badge" width={36} height={36} className="shrink-0" />
            <h1 className="text-xl font-semibold">Sandridge Travel Map</h1>
          </header>

          <PeoplePicker
            people={data.people}
            selected={ordered}
            index={index}
            colors={colors}
            max={colors ? COMPARE_MAX : undefined}
            onChange={setSelected}
          />

          <div className="-mt-2 flex flex-col gap-1">
            <label
              className={`flex items-center gap-2 text-sm ${canCompare ? "" : "cursor-not-allowed text-ink-2"}`}
              title={canCompare ? undefined : "Select two people to compare"}
            >
              <input type="checkbox" checked={!!colors} disabled={!canCompare} onChange={(e) => setCompare(e.target.checked)} />
              Compare two people
            </label>
            {!canCompare && (
              <p className="pl-6 text-xs text-ink-2">Select two people to compare them.</p>
            )}
          </div>
        </div>

        <div className="order-3 flex flex-col gap-5 p-5 pt-4 lg:p-0">
          <PlaceSearch onPick={flyTo} />

          <StatsPanel
            index={index}
            people={data.people}
            selected={ordered}
            colors={colors}
            onFocus={flyTo}
            onShowOnly={(p) => setSelected([p])}
          />
        </div>
      </aside>

      <main ref={mapRef} className="relative order-2 h-[max(320px,70vw)] shrink-0 border-y border-hairline lg:h-auto lg:flex-1 lg:border-0">
        <TravelMap
          index={index}
          selected={ordered}
          colors={colors}
          focus={focus}
          onSelect={(keys) =>
            // Clicking the place that's already open closes it.
            setFocus((cur) => (!keys || (cur && sameKeys(cur.keys, keys)) ? null : { keys }))
          }
        />
        {focus && (
          <CountryDetail
            keys={focus.keys}
            index={index}
            people={data.people}
            selected={ordered}
            colors={colors}
            onClose={() => setFocus(null)}
          />
        )}
      </main>
    </div>
  );
}
