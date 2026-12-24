"use client";
// app/review/[id]/page.tsx — Read-only session review
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { Check, TrendingUp, MessageSquare, Code2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CompanyLogo from "@/app/components/company-logo";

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
  type: "behavioral" | "technical";
  prompt_text: string;
  order_index: number;
};

type Answer = {
  id: string;
  question_id: string;
  user_answer_text: string;
  follow_up_index: number;   // 0 = initial answer, 1 = first follow-up, 2 = second follow-up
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

// ── Score color ───────────────────────────────────────────────────────────────

function scoreColor(score: number) {
  return score >= 7 ? "text-emerald-600" : score >= 5 ? "text-amber-600" : "text-red-500";
}

// ── Single question card ──────────────────────────────────────────────────────

function QuestionCard({ q, index }: { q: QuestionWithData; index: number }) {
  const mainAnswers = q.answers.filter((a) => a.follow_up_index === 0);
  const followUps   = q.answers.filter((a) => a.follow_up_index > 0);

  return (
    <div className="rounded-2xl border border-zinc-100 bg-white overflow-hidden">
      {/* Question header */}
      <div className="flex items-start gap-4 px-6 py-5 border-b border-zinc-100 bg-zinc-50">
        <div className="w-8 h-8 rounded-lg bg-white border border-zinc-100 text-zinc-600 flex items-center justify-center flex-shrink-0">
          {q.type === "behavioral"
            ? <MessageSquare className="w-3.5 h-3.5" />
            : <Code2 className="w-3.5 h-3.5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <p className="text-xs font-medium uppercase tracking-widest text-zinc-400">Q{index + 1} · {q.type}</p>
            {q.feedback?.score != null && (
              <span className={cn("text-sm font-bold tabular-nums", scoreColor(q.feedback.score))}>
                {q.feedback.score}/10
              </span>
            )}
          </div>
          <p className="text-base font-semibold leading-relaxed">{q.prompt_text}</p>
        </div>
      </div>

      <div className="px-6 py-5 space-y-5">
        {/* Main answer */}
        {mainAnswers.length > 0 && (
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-zinc-400 mb-2">Your answer</p>
            <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap bg-zinc-50 rounded-xl p-4 border border-zinc-100">
              {mainAnswers[0].user_answer_text}
            </p>
          </div>
        )}

        {/* Follow-up exchanges */}
        {followUps.map((fu, i) => (
          <div key={fu.id}>
            <p className="text-xs font-medium uppercase tracking-widest text-amber-600 mb-2">Follow-up answer {i + 1}</p>
            <p className="text-sm leading-relaxed whitespace-pre-wrap bg-amber-50/50 rounded-xl p-4 border border-amber-100">
              {fu.user_answer_text}
            </p>
          </div>
        ))}

        {/* Feedback */}
        {q.feedback && (
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            {q.feedback.strengths_text && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <p className="text-xs font-medium uppercase tracking-widest text-emerald-700">Strengths</p>
                </div>
                <p className="text-sm text-foreground leading-relaxed">{q.feedback.strengths_text}</p>
              </div>
            )}
            {q.feedback.gaps_text && (
              <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
                  <p className="text-xs font-medium uppercase tracking-widest text-amber-700">To improve</p>
                </div>
                <p className="text-sm text-foreground leading-relaxed">{q.feedback.gaps_text}</p>
              </div>
            )}
          </div>
        )}

        {q.answers.length === 0 && !q.feedback && (
          <p className="text-sm text-zinc-500 italic">No answer recorded for this question.</p>
        )}
      </div>
    </div>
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
      <main className="w-full max-w-2xl mx-auto px-6 py-16">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 rounded-2xl border border-zinc-100 bg-zinc-50 animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  if (error || !session) {
    return (
      <main className="w-full max-w-2xl mx-auto px-6 py-16">
        <p className="text-destructive mb-4">{error ?? "Session not found."}</p>
        <Link href="/history" className={buttonVariants({ variant: "outline" })}>← Back to history</Link>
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
    <main className="w-full max-w-2xl mx-auto px-6 py-16">
      {/* Header */}
      <div className="flex items-start gap-5 mb-10">
        <CompanyLogo name={name} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <h1 className="text-4xl font-bold tracking-tight">{name}</h1>
            {avgScore != null && (
              <span className={cn("text-lg font-bold tabular-nums", scoreColor(avgScore))}>
                {avgScore}/10 average
              </span>
            )}
          </div>
          <p className="text-zinc-500 text-sm">{session.role} · {formatDate(session.started_at)}</p>
          <p className="text-xs text-zinc-500 mt-0.5">
            {questions.length} question{questions.length !== 1 ? "s" : ""}
            {scores.length > 0 && ` · ${scores.length} scored`}
            {durationLabel && ` · ${durationLabel}`}
          </p>
        </div>
      </div>

      {/* No questions */}
      {questions.length === 0 && (
        <div className="text-center py-16 text-zinc-500">
          <p className="text-base font-medium mb-1">No questions recorded</p>
          <p className="text-sm">This session ended before any questions were answered.</p>
        </div>
      )}

      {/* Question cards */}
      <div className="space-y-5">
        {questions.map((q, i) => (
          <QuestionCard key={q.id} q={q} index={i} />
        ))}
      </div>

      {/* Footer actions */}
      <div className="flex items-center gap-3 mt-10 pt-6 border-t border-zinc-100">
        <Link href="/history" className={buttonVariants({ variant: "outline" })}>
          ← Back to history
        </Link>
        <Link href="/start" className={buttonVariants()}>
          New interview →
        </Link>
      </div>
    </main>
  );
}
