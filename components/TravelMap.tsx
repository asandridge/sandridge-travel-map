"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { select } from "d3-selection";
import "d3-transition"; // adds selection.transition()
import { zoom as d3zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import { COLORS, COMPARE_BOTH, visitedFill } from "@/lib/colors";
import { ENTRIES } from "@/lib/entries";
import { visitorsOf, type VisitIndex } from "@/lib/stats";
import { MAP_HEIGHT, MAP_WIDTH, type MapGeometry } from "@/lib/geo";
import Legend from "./Legend";

interface Hover {
  keys: string[];
  x: number;
  y: number;
  width: number;
}

export interface Focus {
  keys: string[];
  /** Zoom the map to the place (when it was picked from a list rather than on the map). */
  fly?: boolean;
}

export default function TravelMap({
  index,
  selected,
  colors,
  focus,
  onSelect,
}: {
  index: VisitIndex;
  selected: string[];
  /** Person → color while comparing; null for the "how many people" shading. */
  colors: Record<string, string> | null;
  focus: Focus | null;
  onSelect: (keys: string[] | null) => void;
}) {
  const [geo, setGeo] = useState<MapGeometry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [k, setK] = useState(1);
  const [hover, setHover] = useState<Hover | null>(null);
  const [panning, setPanning] = useState(false);
  const highlightRef = useRef<SVGGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/map-geometry.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setGeo)
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!geo || !svgRef.current) return;
    const svg = select(svgRef.current);
    const z = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 60])
      .translateExtent([[0, 0], [MAP_WIDTH, MAP_HEIGHT]])
      .on("start", (ev) => {
        if (ev.sourceEvent?.type === "mousedown") setPanning(true);
        setHover(null);
      })
      .on("end", () => setPanning(false))
      .on("zoom", (ev) => {
        gRef.current?.setAttribute("transform", ev.transform.toString());
        setK(ev.transform.k);
      });
    svg.call(z).on("dblclick.zoom", null);
    zoomRef.current = z;
    return () => {
      svg.on(".zoom", null);
    };
  }, [geo]);

  const zoomBy = (f: number) => svgRef.current && zoomRef.current && select(svgRef.current).transition().duration(250).call(zoomRef.current.scaleBy, f);
  const reset = () => svgRef.current && zoomRef.current && select(svgRef.current).transition().duration(300).call(zoomRef.current.transform, zoomIdentity);

  // Fly to a place picked from the sidebar or search box.
  useEffect(() => {
    if (!focus?.fly || !geo) return;
    const frame = requestAnimationFrame(() => {
      const svg = svgRef.current, z = zoomRef.current, hl = highlightRef.current;
      if (!svg || !z || !hl || !hl.childElementCount) return;
      const b = hl.getBBox();
      const scale = Math.min(12, 0.5 / Math.max(b.width / MAP_WIDTH, b.height / MAP_HEIGHT, 1 / 12));
      const t = zoomIdentity
        .translate(MAP_WIDTH / 2, MAP_HEIGHT / 2)
        .scale(Math.max(1, scale))
        .translate(-(b.x + b.width / 2), -(b.y + b.height / 2));
      select(svg).transition().duration(600).call(z.transform, t);
    });
    return () => cancelAnimationFrame(frame);
  }, [focus, geo]);

  // Keyboard shortcuts while the map is focused: + / - to zoom, 0 to reset.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "+" || e.key === "=") zoomBy(2);
    else if (e.key === "-" || e.key === "_") zoomBy(0.5);
    else if (e.key === "0") reset();
    else return;
    e.preventDefault();
  };

  /** Fill for a place made of these rows, or null if it isn't interactive. */
  const fillFor = useCallback(
    (keys: string[]): string => {
      if (keys.length === 0) return COLORS.inert;
      if (selected.length === 0) return COLORS.land;
      const who = visitorsOf(index, keys, selected);
      if (who.length === 0) return COLORS.land;
      if (colors) return who.length === 1 ? colors[who[0]] : COMPARE_BOTH;
      return visitedFill(who.length, selected.length);
    },
    [index, selected, colors],
  );

  const shapeLayer = useMemo(
    () =>
      geo?.shapes.map((s) => (
        <path
          key={s.id}
          d={s.d}
          fill={fillFor(s.entries)}
          stroke={COLORS.border}
          strokeWidth={0.5}
          vectorEffect="non-scaling-stroke"
          className={s.entries.length ? "cursor-pointer" : undefined}
          data-keys={s.entries.join("|")}
        />
      )),
    [geo, fillFor],
  );

  // Dot radius stays constant on screen as you zoom.
  const r = 3 / k;
  const dotLayer = useMemo(
    () =>
      geo?.dots.map((d) => {
        const fill = fillFor([d.entry]);
        return (
          <g key={d.entry} className="cursor-pointer" data-keys={d.entry}>
            <circle cx={d.x} cy={d.y} r={r * 2.4} fill="transparent" data-keys={d.entry} />
            <circle
              cx={d.x}
              cy={d.y}
              r={r}
              fill={fill === COLORS.land ? "#c9c9c9" : fill}
              stroke="#ffffff"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              data-keys={d.entry}
            />
          </g>
        );
      }),
    [geo, fillFor, r],
  );

  // Outline the hovered place and the one open in the detail panel.
  const outlined = useMemo(() => new Set([...(hover?.keys ?? []), ...(focus?.keys ?? [])]), [hover, focus]);
  const highlightLayer = geo && outlined.size > 0 && (
    <g ref={highlightRef} pointerEvents="none">
      {geo.shapes
        .filter((s) => s.entries.some((e) => outlined.has(e)))
        .map((s) => (
          <path key={s.id} d={s.d} fill="none" stroke="#191919" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        ))}
      {geo.dots
        .filter((d) => outlined.has(d.entry))
        .map((d) => (
          <circle key={d.entry} cx={d.x} cy={d.y} r={r * 1.7} fill="none" stroke="#191919" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        ))}
    </g>
  );

  const keysAt = (target: EventTarget | null): string[] | null => {
    const el = (target as Element | null)?.closest?.("[data-keys]");
    const v = el?.getAttribute("data-keys");
    return v ? v.split("|") : null;
  };

  const onMove = (e: React.MouseEvent) => {
    if (panning) return;
    const keys = keysAt(e.target);
    const box = wrapRef.current?.getBoundingClientRect();
    if (!keys || !box) return hover && setHover(null);
    setHover({ keys, x: e.clientX - box.left, y: e.clientY - box.top, width: box.width });
  };

  const onClick = (e: React.MouseEvent) => {
    // Clicking the sea or a place with no data closes the detail panel.
    onSelect(keysAt(e.target));
  };

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden bg-surface">
      {!geo && (
        <div className="absolute inset-0 grid place-items-center text-sm text-ink-2">
          {error ? `Couldn't load the map: ${error}` : "Loading map…"}
        </div>
      )}
      {geo && (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className={`h-full w-full touch-none select-none outline-none ${panning ? "cursor-grabbing" : "cursor-grab"}`}
          role="application"
          aria-label="World map of places visited. Drag to pan, scroll or press + and − to zoom, 0 to reset."
          tabIndex={0}
          onKeyDown={onKeyDown}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          onClick={onClick}
        >
          <g ref={gRef}>
            <path d={geo.sphere} fill={COLORS.ocean} />
            <path d={geo.graticule} fill="none" stroke={COLORS.graticule} strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
            {shapeLayer}
            {dotLayer}
            {highlightLayer}
            <path d={geo.sphere} fill="none" stroke="#c2c2c2" strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
      )}

      {hover && !panning && (
        <Tooltip
          keys={hover.keys}
          x={hover.x}
          y={hover.y}
          index={index}
          people={selected}
          width={hover.width}
        />
      )}

      <div className="absolute right-4 top-4 flex flex-col overflow-hidden rounded-lg border border-hairline bg-surface text-lg shadow-sm">
        <button className="h-9 w-9 hover:bg-page" onClick={() => zoomBy(2)} aria-label="Zoom in" title="Zoom in (+)">+</button>
        <button className="h-9 w-9 border-t border-hairline hover:bg-page" onClick={() => zoomBy(0.5)} aria-label="Zoom out" title="Zoom out (−)">−</button>
        <button className="h-9 w-9 border-t border-hairline text-sm hover:bg-page" onClick={reset} aria-label="Reset zoom" title="Reset zoom (0)">⟲</button>
      </div>

      <Legend count={selected.length} colors={colors} />
    </div>
  );
}

function Tooltip({
  keys,
  x,
  y,
  index,
  people,
  width,
}: {
  keys: string[];
  x: number;
  y: number;
  index: VisitIndex;
  people: string[];
  width: number;
}) {
  const left = x > width - 280 ? x - 268 : x + 14;
  const shown = keys.slice(0, 7);
  return (
    <div
      className="pointer-events-none absolute z-10 w-64 rounded-lg border border-hairline bg-surface px-3 py-2 text-sm shadow-md"
      style={{ left, top: y + 14 }}
    >
      {shown.map((k) => {
        const who = people.filter((p) => index.get(k)?.has(p));
        return (
          <div key={k} className="py-0.5">
            <div className="font-medium">{ENTRIES[k]?.label ?? k}</div>
            <div className="text-xs text-ink-2">
              {people.length === 0
                ? "No one selected"
                : who.length === 0
                  ? "None of the selected have been"
                  : `${who.length === people.length && people.length > 1 ? "All: " : ""}${who.join(", ")}`}
            </div>
          </div>
        );
      })}
      {keys.length > shown.length && <div className="text-xs text-ink-2">+{keys.length - shown.length} more</div>}
      <div className="mt-1 text-[11px] text-ink-2">Click for details</div>
    </div>
  );
}
