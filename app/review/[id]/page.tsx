"use client";
// app/review/[id]/page.tsx — Read-only session review
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { forgetSession } from "@/lib/supabase-browser";
import Link from "next/link";
import Conversation, { type Turn } from "@/app/components/conversation";
import { buttonVariants } from "@/components/ui/button";
import ScoreMeter from "@/app/components/score-meter";
import type { QuestionType } from "@/lib/prompts";
import { pageTitle, panel } from "@/lib/styles";

// ── Types ─────────────────────────────────────────────────────────────────────

type SessionData = {
  id: string;
  role: string;
  status: string;
  started_at: string;
  custom_company_name: string | null;
  question_count: number;
  duration_seconds: number | null;
  companies: { name: string } | Array<{ name: string }>;
};

type Question = {
  id: string;
  type: QuestionType;
  prompt_text: string;
  order_index: number;
};

type Answer = {
  id: string;
  question_id: string;
  user_answer_text: string;
  follow_up_index: number;   // 0 = initial answer, 1 = first follow-up, 2 = second follow-up
  follow_up_question: string | null;   // what Ash asked after this answer
  spoken_seconds: number | null;       // null when typed
  spoken_words: number | null;
  created_at: string;
};

type Feedback = {
  question_id: string;
  score: number | null;
  strengths_text: string | null;
  gaps_text: string | null;
};

type QuestionWithData = Question & {
  answers: Answer[];
  feedback: Feedback | null;
};

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// ─────────────────────────────────────────────────────────────────────────────

function companyName(s: SessionData): string {
  if (s.custom_company_name) return s.custom_company_name;
  const co = s.companies;
  return (Array.isArray(co) ? co[0]?.name : co?.name) ?? "—";
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });
}

// ── One question, start to finish ─────────────────────────────────────────────

function QuestionReview({ q, index }: { q: QuestionWithData; index: number }) {
  const answers = [...q.answers].sort((a, b) => a.follow_up_index - b.follow_up_index);
  const { score = null, strengths_text, gaps_text } = q.feedback ?? {};
  const turns: Turn[] = answers.map((a, i) => ({
    asked: answers[i - 1]?.follow_up_question ?? null,
    answer: a.user_answer_text,
    speaking: a.spoken_seconds && a.spoken_words ? { seconds: a.spoken_seconds, words: a.spoken_words } : null,
  }));
  const unanswered = answers[answers.length - 1]?.follow_up_question;
  if (unanswered) turns.push({ asked: unanswered, answer: null, speaking: null });

  return (
    <section className="rounded-3xl border border-zinc-100 bg-card p-6 sm:p-10 mb-4 sm:mb-6">
      <div className="flex items-baseline justify-between gap-6 mb-3">
        <p className="text-sm text-primary">Question {index + 1}, {q.type}</p>
        {score != null && (
          <p className="text-3xl font-medium tracking-[-0.04em] tabular-nums whitespace-nowrap">
            {score}<span className="text-sm tracking-normal text-zinc-400"> / 10</span>
          </p>
        )}
      </div>
      <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] leading-snug whitespace-pre-line">{q.prompt_text}</h2>

      <Conversation turns={turns} coding={q.type === "coding"} />

      {(strengths_text || gaps_text) && (
        <div className="grid sm:grid-cols-2 gap-4 mt-8">
          {strengths_text && (
            <div className="rounded-2xl bg-zinc-50 p-5">
              <h3 className="font-medium mb-1.5">Strong</h3>
              <p className="text-zinc-500 leading-relaxed whitespace-pre-line">{strengths_text}</p>
            </div>
          )}
          {gaps_text && (
            <div className="rounded-2xl bg-zinc-50 p-5">
              <h3 className="font-medium mb-1.5">Improve</h3>
              <p className="text-zinc-500 leading-relaxed whitespace-pre-line">{gaps_text}</p>
            </div>
          )}
        </div>
      )}

      {answers.length === 0 && !q.feedback && (
        <p className="text-zinc-500 mt-6">You didn&apos;t answer this one.</p>
      )}
    </section>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ReviewPage({ params }: { params: { id: string } }) {
  const sessionId = params.id;
  const [session, setSession] = useState<SessionData | null>(null);
  const [questions, setQuestions] = useState<QuestionWithData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabase();

    supabase.auth.getSession().then(async ({ data: { session: authSession } }) => {
      if (!authSession) { router.replace("/login"); return; }

      const res = await fetch(
        `/api/review?sessionId=${sessionId}`,
        { headers: { Authorization: `Bearer ${authSession.access_token}` } }
      );
      if (res.status === 401) { await forgetSession(); router.replace("/login"); return; }
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Failed to load session.");
        setLoading(false);
        return;
      }

      const questionList = (json.questions ?? []) as Question[];
      const answerList = (json.answers ?? []) as Answer[];
      const feedbackList = (json.feedback ?? []) as Feedback[];

      const combined: QuestionWithData[] = questionList.map((q) => ({
        ...q,
        answers: answerList.filter((a) => a.question_id === q.id),
        feedback: feedbackList.find((f) => f.question_id === q.id) ?? null,
      }));

      setSession(json.session as SessionData);
      setQuestions(combined);
      setLoading(false);
    });
  }, [sessionId, router]);

  if (loading) {
    return (
      <main className="w-full max-w-3xl mx-auto px-6 py-16" aria-busy="true">
        <div className="h-12 w-64 bg-zinc-100 rounded-lg animate-pulse mb-12" />
        <div className="h-64 bg-zinc-50 rounded-lg animate-pulse" />
      </main>
    );
  }

  if (error || !session) {
    return (
      <main className="w-full max-w-3xl mx-auto px-6 py-16">
        <p className="text-destructive mb-6">{error ?? "We couldn't find this interview."}</p>
        <Link href="/history" className={buttonVariants({ variant: "outline", size: "lg" })}>Back to your interviews</Link>
      </main>
    );
  }

  const name = companyName(session);
  const scores = questions.map((q) => q.feedback?.score).filter((s): s is number => s != null);
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const durationLabel = session.duration_seconds
    ? session.duration_seconds < 60
      ? `${session.duration_seconds}s`
      : `${Math.round(session.duration_seconds / 60)} min`
    : null;

  return (
    <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
      <header className="text-center mb-14">
        <h1 className={`${pageTitle} mx-auto`}>{name}</h1>
        <p className="text-zinc-500 mt-3">
          {session.role}, {formatDate(session.started_at)}
          {durationLabel && `, ${durationLabel}`}
        </p>
        {avgScore != null && (
          <div className="mt-12">
            <p className="text-8xl font-medium tracking-[-0.06em] leading-none tabular-nums">
              {avgScore}<span className="text-2xl tracking-normal text-zinc-400"> / 10</span>
            </p>
            <div className="my-6"><ScoreMeter score={avgScore} /></div>
            <p className="text-zinc-500">
              {scores.length === 1 ? "Your score" : `Average of ${scores.length} answers`}
            </p>
          </div>
        )}
      </header>

      {questions.length === 0 && (
        <p className={`${panel} text-center py-12 px-6 text-zinc-500`}>
          This interview ended before any questions were answered.
        </p>
      )}

      {questions.map((q, i) => <QuestionReview key={q.id} q={q} index={i} />)}

      <div className="flex items-center justify-center gap-3 flex-wrap mt-10">
        <Link href="/start" className={buttonVariants({ size: "lg" })}>New interview</Link>
        <Link href="/history" className={buttonVariants({ variant: "outline", size: "lg" })}>All interviews</Link>
      </div>
    </main>
  );
}
