// lib/progress.ts: turns saved scores into the dashboard's progress charts.
import { QUESTION_TYPES, type QuestionType } from "@/lib/prompts";

export type ScoreRow = {
  score: number;
  session_id: string;
  type: QuestionType | null;
  company: string;
  role: string;
  started_at: string;
};

export type ProgressData = {
  /** Oldest first. */
  interviews: { id: string; company: string; role: string; date: string; score: number }[];
  types: { type: QuestionType; average: number | null; count: number }[];
  weakest: QuestionType | null;
};

const MAX_INTERVIEWS = 12;
const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;

export function buildProgress(rows: ScoreRow[]): ProgressData {
  const bySession = new Map<string, ScoreRow[]>();
  for (const r of rows) bySession.set(r.session_id, [...(bySession.get(r.session_id) ?? []), r]);

  const interviews = [...bySession.entries()]
    .map(([id, r]) => ({
      id,
      company: r[0].company,
      role: r[0].role,
      date: r[0].started_at,
      // Rounded the same way as in the interview lists
      score: Math.round(mean(r.map((x) => x.score))),
    }))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(-MAX_INTERVIEWS);

  const types = QUESTION_TYPES.map((type) => {
    const scores = rows.filter((r) => r.type === type).map((r) => r.score);
    return { type, count: scores.length, average: scores.length ? Math.round(mean(scores) * 10) / 10 : null };
  });

  // One bad answer or a tiny gap isn't a weak spot.
  const tried = types.filter((t) => t.average !== null).sort((a, b) => a.average! - b.average!);
  const [low, next] = tried;
  const weakest = low && next && low.count >= 2 && next.average! - low.average! >= 0.5 ? low.type : null;

  return { interviews, types, weakest };
}
