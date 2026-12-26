"use client";
// app/session/[id]/page.tsx
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import CallRoom from "@/app/components/call-room";
import Conversation, { type Turn } from "@/app/components/conversation";
import QuestionAudio from "@/app/components/question-audio";
import VoiceAnswer from "@/app/components/voice-answer";
import VoiceLine from "@/app/components/voice-line";
import ScoreMeter from "@/app/components/score-meter";
import type { SaidWord } from "@/lib/lip-sync";
import { allowSpeech } from "@/lib/speech";
import type { Speaking } from "@/lib/speaking";
import type { QuestionType } from "@/lib/prompts";
import { cn } from "@/lib/utils";

// ── Language selector ─────────────────────────────────────────────────────────

const LANGUAGES = ["Python", "JavaScript", "Java", "C++"] as const;
type Language = (typeof LANGUAGES)[number];

const LANG_PLACEHOLDER: Record<Language, string> = {
  Python:     "# Write your Python solution here\ndef solution():\n    pass",
  JavaScript: "// Write your JavaScript solution here\nfunction solution() {\n  \n}",
  Java:       "// Write your Java solution here\nclass Solution {\n    public void solve() {\n        \n    }\n}",
  "C++":      "// Write your C++ solution here\n#include <iostream>\nusing namespace std;\n\nvoid solution() {\n    \n}",
};

// ── IDE-style code editor ─────────────────────────────────────────────────────

function CodeEditor({ value, onChange, language }: {
  value: string;
  onChange: (v: string) => void;
  language: Language;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const lines = value ? value.split("\n") : [""];

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const ta = e.currentTarget;
    if (e.key === "Tab") {
      e.preventDefault();
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = value.substring(0, start) + "  " + value.substring(end);
      onChange(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const start = ta.selectionStart;
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const currentLine = value.substring(lineStart, start);
      const indent = currentLine.match(/^(\s*)/)?.[1] ?? "";
      const next = value.substring(0, start) + "\n" + indent + value.substring(ta.selectionEnd);
      onChange(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          const pos = start + 1 + indent.length;
          textareaRef.current.selectionStart = pos;
          textareaRef.current.selectionEnd = pos;
        }
      });
    }
  }

  function syncScroll(e: React.UIEvent<HTMLTextAreaElement>) {
    if (linesRef.current) linesRef.current.scrollTop = e.currentTarget.scrollTop;
  }

  return (
    <div className="rounded-xl overflow-hidden border border-[#2d313b] bg-[#0c0d11] text-sm font-mono">
      {/* Title bar */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-[#14161b] border-b border-[#2d313b]">
        <span className="text-xs text-[#9aa0ad]">solution.{language === "Python" ? "py" : language === "JavaScript" ? "js" : language === "Java" ? "java" : "cpp"}</span>
      </div>
      {/* Editor */}
      <div className="flex relative" style={{ minHeight: 280, maxHeight: 480 }}>
        {/* Line numbers */}
        <div
          ref={linesRef}
          className="overflow-hidden select-none text-right text-xs text-[#7d8391] leading-6 py-4 px-3 bg-[#0c0d11] border-r border-[#24272f] flex-shrink-0"
          style={{ minWidth: "3rem" }}
        >
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={syncScroll}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Your code"
          placeholder={LANG_PLACEHOLDER[language]}
          className="flex-1 py-4 px-4 bg-transparent text-[#f0f2f6] leading-6 text-sm resize-none outline-none overflow-auto"
          style={{ minHeight: 280, maxHeight: 480, tabSize: 2 }}
        />
      </div>
    </div>
  );
}

type Phase =
  | "loading"
  | "select-type"
  | "generating"
  | "answering"
  | "follow-up"
  | "getting-feedback"
  | "feedback"
  | "error";

type Question = {
  id: string;
  prompt_text: string;
  type: QuestionType;
};

type FeedbackData = {
  score: number;
  strengths_text: string | null;
  gaps_text: string | null;
};

type SessionInfo = {
  companyId: string;
  companyName: string;
  customCompanyName: string | null;
  role: string;
};

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await getSupabase().auth.getSession();
  if (!session) throw new Error("Please sign in again.");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.access_token}`,
  };
}

export default function SessionPage({ params, searchParams }: { params: { id: string }; searchParams: { video?: string } }) {
  const sessionId = params.id;
  const video = searchParams.video === "1";

  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("loading");
  const [isBusy, setIsBusy] = useState(false);
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);

  const [question, setQuestion] = useState<Question | null>(null);
  const [previousQuestions, setPreviousQuestions] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState(0);
  // The interview has no questions left after this one
  const [isLast, setIsLast] = useState(false);
  // Proves to /api/speak that we wrote the question on screen
  const [signature, setSignature] = useState("");
  // The sounds in the question, for the interviewer's lips on video
  const [said, setSaid] = useState<SaidWord[]>([]);
  const [initial, setInitial] = useState("You");

  const [answer, setAnswer] = useState("");
  const [followUpQuestion, setFollowUpQuestion] = useState<string | null>(null);
  const [followUpCount, setFollowUpCount] = useState(0);
  const [followUpAnswer, setFollowUpAnswer] = useState("");
  const [exchange, setExchange] = useState("");
  // The same exchange, for showing next to the feedback
  const [turns, setTurns] = useState<Turn[]>([]);

  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [language, setLanguage] = useState<Language>("Python");

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => setInitial(data.session?.user.email?.[0]?.toUpperCase() ?? "You"));
    supabase
      .from("sessions")
      .select("company_id, role, custom_company_name, companies(name)")
      .eq("id", sessionId)
      .single()
      .then(({ data, error: err }) => {
        if (err || !data) { setError("Session not found."); setPhase("error"); return; }
        const co = data.companies as { name: string } | Array<{ name: string }>;
        const companyName = Array.isArray(co) ? co[0]?.name : co?.name;
        setSessionInfo({
          companyId: data.company_id as string,
          companyName: companyName ?? "",
          customCompanyName: (data.custom_company_name as string | null) ?? null,
          role: data.role as string,
        });
        setPhase("select-type");
      });
  }, [sessionId]);

  async function generateQuestion(type: QuestionType) {
    if (!sessionInfo) return;
    allowSpeech();
    setPhase("generating");
    setError(null);
    try {
      const res = await fetch("/api/generate-question", {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({ sessionId, companyId: sessionInfo.companyId, role: sessionInfo.role, type, previousQuestions, customCompanyName: sessionInfo.customCompanyName }),
      });
      const json = await res.json();
      if (json.isLast) setIsLast(true);
      if (!res.ok || json.error) throw new Error(json.error ?? "Failed to generate question.");
      setQuestion(json.question);
      setSignature(json.signature);
      setSaid(json.said ?? []);
      setPreviousQuestions((prev) => [...prev, json.question.prompt_text]);
      setQuestionCount((c) => c + 1);
      setAnswer(""); setFollowUpCount(0); setFollowUpQuestion(null); setFollowUpAnswer(""); setExchange("");
      setPhase("answering");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPhase("select-type");
    }
  }

  async function submitMainAnswer(speaking: Speaking | null) {
    if (!question || !sessionInfo || !answer.trim()) return;
    setIsBusy(true); setError(null);
    const currentExchange = `Interviewer: ${question.prompt_text}\nCandidate: ${answer}`;
    try {
      const res = await fetch("/api/follow-up", {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({ sessionId, questionId: question.id, originalQuestion: question.prompt_text, userAnswer: answer, companyId: sessionInfo.companyId, followUpCount: 0, customCompanyName: sessionInfo.customCompanyName, speaking }),
      });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error ?? "Failed to process answer.");
      setTurns([{ asked: null, answer, speaking }]);
      if (json.followUp) {
        setExchange(currentExchange); setFollowUpQuestion(json.followUp); setSignature(json.signature); setSaid(json.said ?? []); setFollowUpCount(1); setFollowUpAnswer(""); setPhase("follow-up");
      } else {
        await getFeedback(currentExchange);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsBusy(false);
    }
  }

  async function submitFollowUpAnswer(speaking: Speaking | null) {
    if (!question || !sessionInfo || !followUpQuestion || !followUpAnswer.trim()) return;
    setIsBusy(true); setError(null);
    const fullExchange = `${exchange}\nInterviewer: ${followUpQuestion}\nCandidate: ${followUpAnswer}`;
    try {
      const res = await fetch("/api/follow-up", {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({ sessionId, questionId: question.id, originalQuestion: question.prompt_text, userAnswer: followUpAnswer, companyId: sessionInfo.companyId, followUpCount, customCompanyName: sessionInfo.customCompanyName, speaking }),
      });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error ?? "Failed to process answer.");
      setTurns((prev) => [...prev, { asked: followUpQuestion, answer: followUpAnswer, speaking }]);
      if (json.followUp) {
        setExchange(fullExchange); setFollowUpQuestion(json.followUp); setSignature(json.signature); setSaid(json.said ?? []); setFollowUpCount((c) => c + 1); setFollowUpAnswer("");
      } else {
        await getFeedback(fullExchange);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsBusy(false);
    }
  }

  async function getFeedback(exchangeText: string) {
    if (!question || !sessionInfo) return;
    setPhase("getting-feedback");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({ sessionId, questionId: question.id, companyId: sessionInfo.companyId, type: question.type, question: question.prompt_text, answerExchange: exchangeText, customCompanyName: sessionInfo.customCompanyName }),
      });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error ?? "Failed to get feedback.");
      setFeedback(json.feedback);
      setPhase("feedback");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to get feedback.");
      setPhase("feedback");
    }
  }

  function startNextQuestion() {
    setQuestion(null); setFeedback(null); setAnswer(""); setFollowUpAnswer("");
    setFollowUpQuestion(null); setExchange(""); setError(null); setPhase("select-type");
  }

  async function endSession() {
    const supabase = getSupabase();
    const { data: { session: authSession } } = await supabase.auth.getSession();
    if (!authSession) return;
    await fetch("/api/sessions/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, accessToken: authSession.access_token }),
    });
    router.push(`/review/${sessionId}`);
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  if (video && phase !== "error") {
    const company = sessionInfo?.customCompanyName ?? sessionInfo?.companyName;
    const asked = phase === "follow-up" ? followUpQuestion : phase === "answering" ? question?.prompt_text : null;
    const coding = phase === "answering" && question?.type === "coding";
    return (
      <CallRoom
        title={sessionInfo ? `${company}, ${sessionInfo.role}` : ""}
        initial={initial}
        phase={phase === "loading" ? "connecting" : phase === "select-type" ? "choosing" : phase === "feedback" ? "feedback" : asked ? "answering" : "waiting"}
        waitingFor={phase === "getting-feedback" ? "Ash is scoring your answer" : "Ash is choosing a question"}
        asking={asked ? { sessionId, text: asked, signature, said } : null}
        getHeaders={authHeaders}
        answer={phase === "follow-up" ? followUpAnswer : answer}
        onAnswer={phase === "follow-up" ? setFollowUpAnswer : setAnswer}
        onSubmit={phase === "follow-up" ? submitFollowUpAnswer : submitMainAnswer}
        busy={isBusy}
        error={error}
        editor={coding ? <CodeAnswer value={answer} onChange={setAnswer} language={language} onLanguage={setLanguage} /> : null}
        feedback={feedback}
        question={question}
        turns={turns}
        isLast={isLast}
        onChoose={generateQuestion}
        onNext={startNextQuestion}
        onEnd={questionCount ? endSession : () => router.push("/dashboard")}
      />
    );
  }

  if (phase === "loading") {
    return (
      <main className="w-full max-w-2xl mx-auto px-6 py-16">
        <p className="text-zinc-500 text-sm animate-pulse">Loading session…</p>
      </main>
    );
  }

  if (phase === "error") {
    return (
      <main className="w-full max-w-2xl mx-auto px-6 py-16">
        <p className="text-destructive mb-4">{error}</p>
        <Link href="/start" className={buttonVariants({ variant: "outline" })}>
          ← Back to start
        </Link>
      </main>
    );
  }

  const company = sessionInfo?.customCompanyName ?? sessionInfo?.companyName;

  return (
    <main className="w-full max-w-3xl mx-auto px-6 pt-8 pb-20 flex-1 flex flex-col">
      <div className="flex items-center justify-between gap-4 text-sm text-zinc-500">
        <span>{company}, {sessionInfo?.role}</span>
        {questionCount > 0 && <span className="whitespace-nowrap">Question {questionCount}</span>}
      </div>

      {/* ── Pick type ── */}
      {phase === "select-type" && (
        <div className="my-auto py-14">
          <h1 className={cn(bigText, "text-center mb-12")}>
            {questionCount === 0 ? "What do you want to practice?" : "What's next?"}
          </h1>
          <div className="grid sm:grid-cols-3 gap-4">
            <TypeChoice title="Behavioral" desc="Tell me about a time… Best answered out loud." onClick={() => generateQuestion("behavioral")} />
            <TypeChoice title="Technical" desc="Explain the skills and tools this job needs, out loud." onClick={() => generateQuestion("technical")} />
            <TypeChoice title="Coding" desc="Solve a problem in the code editor." onClick={() => generateQuestion("coding")} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive mt-6 text-center">{error}</p>}
          {isLast && (
            <div className="mt-8 text-center">
              <Button onClick={endSession} size="lg">End and review</Button>
            </div>
          )}
        </div>
      )}

      {/* ── Waiting on the AI ── */}
      {(phase === "generating" || phase === "getting-feedback") && (
        <div className="my-auto py-14 text-center" role="status">
          <VoiceLine active />
          <p className="text-zinc-500 mt-8">
            {phase === "generating" ? "Finding your question" : "Scoring your answer"}
          </p>
        </div>
      )}

      {/* ── Answering ── */}
      {phase === "answering" && question && (
        <div className="my-auto pt-14">
          <h1 className={cn(question.type === "coding" ? "text-xl sm:text-2xl font-medium tracking-[-0.02em] leading-snug" : questionSize(question.prompt_text), "whitespace-pre-line")}>
            {question.prompt_text}
          </h1>
          <QuestionAudio
            key={`audio-${question.id}`}
            sessionId={sessionId}
            text={question.prompt_text}
            signature={signature}
            getHeaders={authHeaders}
            className={question.type === "coding" ? "-ml-3" : "justify-center"}
          />

          {question.type === "coding" ? (
            <div className="mt-8 space-y-4">
              <CodeAnswer value={answer} onChange={setAnswer} language={language} onLanguage={setLanguage} />
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button onClick={() => submitMainAnswer(null)} disabled={!answer.trim() || isBusy} size="lg">
                {isBusy ? "Reading your answer" : "Finish answer"}
              </Button>
            </div>
          ) : (
            <VoiceAnswer
              key={question.id}
              value={answer}
              onChange={setAnswer}
              onSubmit={submitMainAnswer}
              busy={isBusy}
              error={error}
              hint="You can also type your answer."
            />
          )}
        </div>
      )}

      {/* ── Follow-up ── */}
      {phase === "follow-up" && question && followUpQuestion && (
        <div className="my-auto pt-14">
          <p className="text-primary text-center mb-4">Follow-up</p>
          <h1 className={questionSize(followUpQuestion)}>{followUpQuestion}</h1>
          <QuestionAudio
            key={`audio-${followUpQuestion}`}
            sessionId={sessionId}
            text={followUpQuestion}
            signature={signature}
            getHeaders={authHeaders}
            className="justify-center"
          />
          <VoiceAnswer
            key={followUpQuestion}
            value={followUpAnswer}
            onChange={setFollowUpAnswer}
            onSubmit={submitFollowUpAnswer}
            busy={isBusy}
            error={error}
            hint="Add the specific detail or outcome they're asking for."
          />
          <details className="text-sm text-zinc-500 border-t border-zinc-100 pt-4">
            <summary className="cursor-pointer hover:text-foreground transition-colors">Original question and your answer</summary>
            <p className="mt-4 text-foreground">{question.prompt_text}</p>
            <p className="mt-2 whitespace-pre-line leading-relaxed">{answer}</p>
          </details>
        </div>
      )}

      {/* ── Feedback ── */}
      {phase === "feedback" && (
        <div className="my-auto pt-14">
          {error && !feedback && <p role="alert" className="text-destructive text-center">{error}</p>}

          {feedback && (
            <>
              <h1 className="text-center text-8xl sm:text-9xl font-medium tracking-[-0.06em] leading-none tabular-nums">
                {feedback.score}<span className="text-2xl tracking-normal text-zinc-400"> / 10</span>
              </h1>
              <div className="mt-8 mb-6"><ScoreMeter score={feedback.score} /></div>
              {/* The API sends no written feedback to free users */}
              {!feedback.strengths_text && !feedback.gaps_text ? (
                <p className="mt-12 py-8 px-6 rounded-3xl border border-zinc-100 bg-card text-center text-zinc-500">
                  Want to know what was strong and what to improve?{" "}
                  <Link href="/pricing" className="text-primary underline underline-offset-4">
                    Upgrade for full feedback
                  </Link>
                </p>
              ) : (
                <div className="mt-12 grid sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="rounded-3xl border border-zinc-100 bg-card p-6 sm:p-7">
                    <h2 className="font-medium mb-2">Strong</h2>
                    <p className="text-zinc-500 leading-relaxed whitespace-pre-line">{feedback.strengths_text}</p>
                  </div>
                  <div className="rounded-3xl border border-zinc-100 bg-card p-6 sm:p-7">
                    <h2 className="font-medium mb-2">Improve</h2>
                    <p className="text-zinc-500 leading-relaxed whitespace-pre-line">{feedback.gaps_text}</p>
                  </div>
                </div>
              )}

              {question && (
                <section className="mt-4 sm:mt-6 rounded-3xl border border-zinc-100 bg-card p-6 sm:p-10">
                  <p className="text-sm text-primary mb-3">The question</p>
                  <h2 className="text-xl font-medium tracking-[-0.02em] leading-snug whitespace-pre-line">{question.prompt_text}</h2>
                  <Conversation turns={turns} coding={question.type === "coding"} />
                </section>
              )}
            </>
          )}

          {isLast && <p className="text-zinc-500 text-center pt-10">That was the last question in this interview.</p>}
          <div className={cn("flex items-center justify-center gap-3 flex-wrap", isLast ? "pt-6" : "pt-10")}>
            {!isLast && <Button onClick={startNextQuestion} size="lg">Next question</Button>}
            <Button onClick={endSession} variant={isLast ? "default" : "outline"} size="lg">End and review</Button>
          </div>
        </div>
      )}
    </main>
  );
}

const bigText = "text-3xl sm:text-[2.75rem] font-medium tracking-[-0.035em] leading-[1.15]";

// Long questions get smaller type so the voice line stays on screen.
function questionSize(text: string) {
  return cn(
    "text-center max-w-2xl mx-auto",
    text.length > 170 ? "text-xl sm:text-[1.7rem] font-medium tracking-[-0.02em] leading-[1.35]" : bigText
  );
}

function TypeChoice({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex flex-col justify-start text-left rounded-3xl border border-zinc-100 bg-card p-7 sm:p-9 hover:border-primary transition-colors">
      <span className="w-full flex items-center justify-between text-xl font-medium mb-1.5 group-hover:text-primary transition-colors">
        {title}
        <span aria-hidden="true" className="text-primary transition-transform group-hover:translate-x-1">→</span>
      </span>
      <span className="text-zinc-500">{desc}</span>
    </button>
  );
}

function CodeAnswer({ value, onChange, language, onLanguage }: { value: string; onChange: (v: string) => void; language: Language; onLanguage: (l: Language) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Programming language">
        {LANGUAGES.map((lang) => (
          <button
            key={lang}
            type="button"
            aria-pressed={language === lang}
            onClick={() => onLanguage(lang)}
            className={cn(
              "px-4 py-1.5 rounded-lg text-sm transition-colors border",
              language === lang
                ? "border-primary text-primary"
                : "border-transparent text-zinc-500 hover:text-foreground"
            )}
          >
            {lang}
          </button>
        ))}
      </div>
      <CodeEditor value={value} onChange={onChange} language={language} />
    </div>
  );
}
