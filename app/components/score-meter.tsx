const BARS = 40;

/** Ten small bars for lists. */
export function MiniMeter({ score }: { score: number | null }) {
  if (score === null) return <span className="text-sm text-zinc-400">No score</span>;
  return (
    <span className="inline-flex items-center gap-3">
      <span aria-hidden="true" className="hidden sm:flex items-center gap-[3px] h-5">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={i < score ? "w-[3px] rounded-full bg-primary" : "w-[3px] h-1 rounded-full bg-zinc-200"}
            style={i < score ? { height: `${40 + i * 6}%` } : undefined}
          />
        ))}
      </span>
      <span className="tabular-nums whitespace-nowrap w-12 text-right">
        {score}<span className="text-sm text-zinc-400"> / 10</span>
      </span>
    </span>
  );
}


/** The voice line at rest: filled up to the score. */
export default function ScoreMeter({ score }: { score: number }) {
  const filled = Math.round((score / 10) * BARS);
  return (
    <div role="img" aria-label={`Score: ${score} out of 10`} className="flex items-center justify-center gap-1 h-12">
      {Array.from({ length: BARS }, (_, i) => (
        <span
          key={i}
          className={i < filled ? "w-[3px] rounded-full bg-primary" : "w-[3px] rounded-full bg-zinc-200"}
          style={{ height: i < filled ? `${40 + Math.round(60 * ((i + 1) / BARS))}%` : "25%" }}
        />
      ))}
    </div>
  );
}
