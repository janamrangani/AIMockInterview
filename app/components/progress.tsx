import Link from "next/link";
import { panel, sectionTitle } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { ProgressData } from "@/lib/progress";

const TYPE_NAMES = { behavioral: "Behavioral", technical: "Technical", coding: "Coding" };

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Scores over time, and the average for each kind of question. */
export default function Progress({ data }: { data: ProgressData }) {
  const { interviews, types, weakest } = data;
  if (!interviews.length) return null;
  const first = interviews[0], last = interviews[interviews.length - 1];
  const untried = types.filter((t) => t.average === null);

  return (
    <section className="mb-14">
      <h2 className={`${sectionTitle} mb-4`}>Your progress</h2>
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4 sm:gap-6">
        <div className={`${panel} p-6 sm:p-8 flex flex-col`}>
          <h3 className="font-medium">Score for each interview</h3>
          <p className="text-zinc-500 mt-1">
            {interviews.length === 1
              ? "Finish one more interview to see how your scores change."
              : `From ${first.score} to ${last.score} over your last ${interviews.length} scored interviews.`}
          </p>
          <ol className="mt-auto pt-10 flex justify-start gap-0.5 border-b border-zinc-200">
            {interviews.map((s, i) => (
              <li key={s.id} className="relative flex-1 min-w-0 max-w-20">
                <Link
                  href={`/review/${s.id}`}
                  aria-label={`${s.company}, ${s.role}, ${shortDate(s.date)}: ${s.score} out of 10`}
                  className="group flex h-44 flex-col items-center justify-end rounded-t-lg hover:bg-zinc-100 transition-colors"
                >
                  <span className="mb-1.5 text-sm">{s.score}</span>
                  <span className="block w-1/2 max-w-6 rounded-t bg-primary" style={{ height: `${s.score * 8}%` }} />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max max-w-44 rounded-xl border border-zinc-200 bg-popover px-3 py-2 text-left text-sm shadow-lg group-hover:block group-focus-visible:block",
                      i < interviews.length / 2 ? "left-0" : "right-0"
                    )}
                  >
                    <span className="block font-medium">{s.score} / 10</span>
                    <span className="block text-zinc-500 break-words">{s.company}, {s.role}</span>
                    <span className="block text-zinc-500">{shortDate(s.date)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <p aria-hidden="true" className="mt-2 flex justify-between text-sm text-zinc-500">
            <span>{shortDate(first.date)}</span>
            {interviews.length > 6 && <span>{shortDate(last.date)}</span>}
          </p>
        </div>

        <div className={`${panel} p-6 sm:p-8`}>
          <h3 className="font-medium">Average by question type</h3>
          <p className="text-zinc-500 mt-1">
            {weakest
              ? `Practice ${weakest} next. It's your lowest so far.`
              : untried.length
                ? `You haven't tried ${untried.map((t) => t.type).join(" or ")} yet.`
                : "No clear weak spot so far."}
          </p>
          <dl className="mt-7 space-y-6">
            {types.map((t) => (
              <div key={t.type}>
                <div className="flex items-baseline justify-between gap-3">
                  <dt>
                    {TYPE_NAMES[t.type]}
                    {t.count > 0 && <span className="text-sm text-zinc-500">, {t.count} {t.count === 1 ? "answer" : "answers"}</span>}
                  </dt>
                  <dd className={t.average === null ? "text-sm text-zinc-500" : "font-medium"}>
                    {t.average ?? "Not tried yet"}
                    {t.average !== null && <span className="text-sm font-normal text-zinc-500"> / 10</span>}
                  </dd>
                </div>
                <div aria-hidden="true" className="mt-2.5 h-2 rounded-r bg-zinc-100">
                  {t.average !== null && <div className="h-full rounded-r bg-primary" style={{ width: `${t.average * 10}%` }} />}
                </div>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
