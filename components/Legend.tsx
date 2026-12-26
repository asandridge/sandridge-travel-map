import { COLORS, COMPARE_BOTH } from "@/lib/colors";

function Swatch({ background, className = "w-3" }: { background: string; className?: string }) {
  return <span className={`inline-block h-3 shrink-0 rounded-sm border border-black/10 ${className}`} style={{ background }} />;
}

export default function Legend({ count, colors }: { count: number; colors: Record<string, string> | null }) {
  if (count === 0) return null;

  return (
    <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-hairline bg-surface/95 px-3 py-2 text-xs text-ink-2 shadow-sm">
      <span className="flex items-center gap-1.5">
        <Swatch background={COLORS.land} />
        Not visited
      </span>
      {colors ? (
        <>
          {Object.entries(colors).map(([p, c]) => (
            <span key={p} className="flex items-center gap-1.5 text-ink">
              <Swatch background={c} />
              {p}
            </span>
          ))}
          {count > 1 && (
            <span className="flex items-center gap-1.5">
              <Swatch background={COMPARE_BOTH} />
              Both
            </span>
          )}
        </>
      ) : count > 1 ? (
        // Several people: darker blue = more of them have been.
        <span className="flex items-center gap-1.5">
          1
          <Swatch background={`linear-gradient(to right, ${COLORS.ramp.join(",")})`} className="w-16" />
          {count} people
        </span>
      ) : (
        <span className="flex items-center gap-1.5">
          <Swatch background={COLORS.ramp[5]} />
          Visited
        </span>
      )}
    </div>
  );
}
