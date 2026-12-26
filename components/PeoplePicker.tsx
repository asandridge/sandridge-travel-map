"use client";

import { counts, type VisitIndex } from "@/lib/stats";

export default function PeoplePicker({
  people,
  selected,
  index,
  colors,
  max,
  onChange,
}: {
  people: string[];
  selected: string[];
  index: VisitIndex;
  /** Person → color while comparing. */
  colors: Record<string, string> | null;
  /** Most people that can be selected at once (compare mode). */
  max?: number;
  onChange: (next: string[]) => void;
}) {
  const toggle = (p: string) =>
    onChange(selected.includes(p) ? selected.filter((x) => x !== p) : [...selected, p]);

  const full = max !== undefined && selected.length >= max;
  const allOn = selected.length === people.length || max !== undefined;
  const noneOn = selected.length === 0;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-2">
          People <span className="font-normal normal-case">({selected.length} of {people.length})</span>
        </h2>
        <div className="flex gap-3 text-xs">
          <button className="text-accent hover:underline disabled:text-ink-2 disabled:no-underline" disabled={allOn} onClick={() => onChange(people)}>
            All
          </button>
          <button className="text-accent hover:underline disabled:text-ink-2 disabled:no-underline" disabled={noneOn} onClick={() => onChange([])}>
            None
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {people.map((p) => {
          const on = selected.includes(p);
          const c = counts(index, [p]);
          const color = colors?.[p];
          const blocked = !on && full;
          return (
            <button
              key={p}
              aria-pressed={on}
              disabled={blocked}
              onClick={(e) => (e.altKey || e.metaKey ? onChange([p]) : toggle(p))}
              onDoubleClick={() => onChange([p])}
              title={
                blocked
                  ? `Compare shows ${max} people at a time. Deselect someone first.`
                  : `${p}: ${c.centuryClub} Century Club places, ${c.real} countries\nClick to toggle · double-click to show only ${p}`
              }
              style={color ? { borderColor: color } : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors active:scale-95 disabled:opacity-40 disabled:active:scale-100 ${
                color
                  ? "border-2 bg-surface px-[11px] py-[3px] font-medium text-ink"
                  : on
                    ? "border-accent bg-accent text-white hover:bg-[#2370cd]"
                    : "border-hairline bg-surface text-ink-2 enabled:hover:border-ink-2 enabled:hover:text-ink"
              }`}
            >
              {color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden />}
              {p}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-ink-2">Tip: double-click a name to show just that person.</p>
    </section>
  );
}
