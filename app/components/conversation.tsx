import { Fragment } from "react";
import { cn } from "@/lib/utils";

/** One answer, and the follow-up it replied to. The first answer has no follow-up. */
export type Turn = { asked: string | null; answer: string | null };

/** What was said after a question: each answer, with Ash's follow-ups in between. */
export default function Conversation({ turns, coding }: { turns: Turn[]; coding: boolean }) {
  return (
    <>
      {turns.map((t, i) => (
        <Fragment key={i}>
          {t.asked && (
            <div className="mt-8 border-t border-zinc-100 pt-8">
              <h3 className="text-sm text-primary mb-2">Ash&apos;s follow-up</h3>
              <p className="text-lg font-medium tracking-[-0.01em] leading-snug break-words">{t.asked}</p>
              {t.answer === null && <p className="mt-3 text-zinc-500">You didn&apos;t answer this one.</p>}
            </div>
          )}
          {t.answer !== null && (
            <div className={t.asked ? "mt-6" : "mt-8"}>
              <h3 className="text-sm text-zinc-500 mb-2">
                {/* Interviews from before follow-up questions were saved have only the answers. */}
                {i === 0 || t.asked ? "Your answer" : `Follow-up answer ${i}`}
              </h3>
              <p className={cn("leading-relaxed whitespace-pre-wrap break-words", coding && i === 0 && "font-mono text-sm rounded-xl bg-zinc-50 p-5")}>
                {t.answer}
              </p>
            </div>
          )}
        </Fragment>
      ))}
    </>
  );
}
