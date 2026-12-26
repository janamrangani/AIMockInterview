"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Captions, CaptionsOff, Keyboard, Mic, MicOff, PhoneOff, RotateCcw, Video, VideoOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Conversation, { type Turn } from "@/app/components/conversation";
import Interviewer from "@/app/components/interviewer";
import ScoreMeter from "@/app/components/score-meter";
import { formatTime, useVoice } from "@/app/components/voice-answer";
import { getSound, onSoundChange, speak, stopSpeaking, type Spoken } from "@/lib/speech";
import type { Speaking } from "@/lib/speaking";
import type { QuestionType } from "@/lib/prompts";
import { cn } from "@/lib/utils";

const round = "grid place-items-center w-12 h-12 rounded-full transition-colors disabled:opacity-40";
const quiet = "bg-secondary hover:bg-zinc-200";
const lit = "bg-foreground text-background";

type Props = {
  title: string;
  /** Shown in your tile while your camera is off. */
  initial: string;
  phase: "connecting" | "choosing" | "waiting" | "answering" | "feedback";
  waitingFor: string;
  /** What Ash is asking. Null when there is no question. */
  asking: Spoken | null;
  getHeaders: () => Promise<Record<string, string>>;
  answer: string;
  onAnswer: (text: string) => void;
  onSubmit: (speaking: Speaking | null) => void;
  busy: boolean;
  error: string | null;
  /** The code editor, for coding questions. Shown the way a shared screen is. */
  editor: React.ReactNode;
  feedback: { score: number; strengths_text: string | null; gaps_text: string | null } | null;
  /** The question that was just scored, and what was said after it. */
  question: { prompt_text: string; type: QuestionType } | null;
  turns: Turn[];
  isLast: boolean;
  onChoose: (type: QuestionType) => void;
  onNext: () => void;
  onEnd: () => void;
};

function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const here = useRef(true);

  useEffect(() => {
    here.current = true;
    return () => { here.current = false; };
  }, []);

  // Turns the camera light off when the camera is switched off or the call closes.
  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  async function toggle() {
    if (stream) return setStream(null);
    setProblem(null);
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      // The call may have ended while the browser was asking.
      if (here.current) setStream(next);
      else next.getTracks().forEach((track) => track.stop());
    } catch {
      setProblem("Your camera is blocked or missing. You can carry on without it.");
    }
  }

  return { stream, problem, toggle };
}

// Your own tile. The picture stays on this screen: it is never sent or saved.
function SelfView({ stream, initial, listening, small }: { stream: MediaStream | null; initial: string; listening: boolean; small: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className={cn("absolute right-3 top-3 aspect-[4/3] rounded-xl overflow-hidden bg-secondary ring-2 transition-shadow", listening ? "ring-primary" : "ring-background/60", small ? "w-24" : "w-28 sm:w-56")}>
      {stream ? (
        <video ref={videoRef} autoPlay playsInline muted aria-label="Your camera" className="w-full h-full object-cover -scale-x-100" />
      ) : (
        <span aria-hidden="true" className="grid place-items-center w-full h-full">
          <span className={cn("grid place-items-center rounded-full bg-primary text-primary-foreground font-medium", small ? "w-9 h-9" : "w-11 h-11 sm:w-16 sm:h-16 sm:text-2xl")}>{initial}</span>
        </span>
      )}
      <span className="absolute left-1.5 bottom-1.5 rounded-md bg-background/70 px-1.5 text-xs">You</span>
    </div>
  );
}

/** The whole interview as a full-screen video call. */
export default function CallRoom({ title, initial, phase, waitingFor, asking, getHeaders, answer, onAnswer, onSubmit, busy, error, editor, feedback, question: scored, turns, isLast, onChoose, onNext, onEnd }: Props) {
  const sound = useSyncExternalStore(onSoundChange, getSound, () => null);
  const voice = useVoice(onAnswer);
  const camera = useCamera();
  const [voiceState, setVoiceState] = useState<"idle" | "loading" | "speaking" | "failed">("idle");
  const [seconds, setSeconds] = useState(0);
  const [captions, setCaptions] = useState(true);
  const [typing, setTyping] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // Once you have used the microphone, it comes back on by itself when Ash finishes a question.
  const handsFree = useRef(false);
  const latest = useRef(answer);
  latest.current = answer;

  const answering = phase === "answering";
  const speaking = voiceState === "speaking";
  const canSpeak = answering && !editor && voice.supported && !busy;
  const question = asking?.text;

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    const before = document.body.style.overflow;
    // The page behind the call must not scroll.
    document.body.style.overflow = "hidden";
    return () => { clearInterval(timer); document.body.style.overflow = before; };
  }, []);

  const ask = useCallback(() => {
    if (asking) speak(asking, getHeaders, setVoiceState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asking?.signature]);

  useEffect(() => {
    // Without speech to text, typing is the only way to answer.
    setTyping(!!asking && !voice.supported);
    voice.forget();
    ask();
    return stopSpeaking;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);

  const wasSpeaking = useRef(false);
  useEffect(() => {
    if (wasSpeaking.current && voiceState === "idle" && handsFree.current && canSpeak) voice.start(latest.current, true);
    wasSpeaking.current = speaking;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceState]);

  function toggleMic() {
    handsFree.current = !voice.listening;
    if (voice.listening) voice.pause();
    else voice.start(answer);
  }

  function repeat() {
    voice.cancel();
    ask();
  }

  function submit() {
    voice.cancel();
    stopSpeaking();
    onSubmit(voice.measure(answer));
  }

  const status =
    phase === "connecting" ? "Connecting"
    : phase === "waiting" ? waitingFor
    : !answering ? null
    : busy ? "Ash is thinking"
    : voiceState === "loading" ? "Ash is about to speak"
    : speaking ? "Ash is speaking"
    : voice.listening ? "Listening to you"
    : editor ? null
    : answer.trim() ? "Finish your answer, or keep going"
    : voice.supported ? "Your turn. Turn on your mic to answer"
    : "Your turn. Type your answer";

  const panel = phase === "feedback" || (typing && answering && !editor);
  // The end of what you have said so far, starting at a whole word.
  const said = answer.trim();
  const heard = said.length > 160 ? `…${said.slice(-160).replace(/^\S*\s/, "")}` : said;
  const yourTurn = canSpeak && !voice.listening && !said && voiceState !== "loading" && !speaking;

  return (
    <main className="dark fixed inset-0 z-[60] flex flex-col bg-background text-foreground">
      <h1 className="sr-only">Video interview: {title}</h1>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 p-3 pb-0">
        {/* Ash. Always the same element, so he never reloads during the call. */}
        <section
          key="ash"
          aria-label="Ash"
          className={cn(
            "relative rounded-2xl overflow-hidden bg-card ring-2 transition-shadow",
            speaking ? "ring-primary" : "ring-transparent",
            editor ? "h-44 shrink-0 lg:h-auto lg:w-80 lg:aspect-[4/5] lg:self-start lg:order-2" : panel ? "h-[34%] shrink-0 lg:h-auto lg:shrink lg:flex-1" : "flex-1 min-h-0"
          )}
        >
          <Interviewer audio={sound?.audio ?? null} track={sound?.track ?? null} listening={answering && !sound} />
          <p className="absolute left-3 top-3 rounded-lg bg-background/70 px-2.5 py-1 text-sm">Ash, AI interviewer</p>
          <SelfView stream={camera.stream} initial={initial} listening={voice.listening} small={!!editor || panel} />

          {phase === "choosing" && (
            <div className="absolute inset-x-3 bottom-3 sm:bottom-6 mx-auto max-w-xl rounded-2xl bg-background/90 p-5 sm:p-6 text-center">
              <p className="text-xl sm:text-2xl font-medium tracking-[-0.02em]">{isLast ? "That was the last question." : "What should Ash ask you?"}</p>
              {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
              <div className="mt-4 flex justify-center gap-3 flex-wrap">
                {isLast ? (
                  <Button size="lg" onClick={onEnd}>End and review</Button>
                ) : (
                  <>
                    <Button size="lg" onClick={() => onChoose("behavioral")}>Behavioral</Button>
                    <Button size="lg" variant="outline" onClick={() => onChoose("technical")}>Technical</Button>
                    <Button size="lg" variant="outline" onClick={() => onChoose("coding")}>Coding</Button>
                  </>
                )}
              </div>
            </div>
          )}

          {!editor && phase !== "choosing" && phase !== "feedback" && (
            <div className="absolute inset-x-3 bottom-3 sm:bottom-5 flex flex-col items-center gap-2">
              {status && <p role="status" className="rounded-full bg-background/80 px-3.5 py-1 text-sm text-center">{status}</p>}
              {answering && captions && !typing && (
                <div className="max-w-3xl rounded-xl bg-background/85 px-4 py-3 text-base sm:text-lg leading-snug">
                  <p><span className="text-primary font-medium">Ash </span>{question}</p>
                  {heard && (
                    <p className="mt-2 pt-2 border-t border-zinc-200 text-zinc-600">
                      <span className="text-foreground font-medium">You </span>{heard}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {editor && (
          <section key="editor" aria-label="Coding question" className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-card p-4 sm:p-6 lg:order-1">
            <p className="mb-5 text-lg sm:text-xl font-medium tracking-[-0.01em] leading-snug whitespace-pre-line">{question}</p>
            {editor}
            {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          </section>
        )}

        {panel && (
          <aside key="panel" aria-label={phase === "feedback" ? "Your score" : "Your answer"} className="flex-1 min-h-0 lg:flex-none lg:w-96 rounded-2xl bg-card p-5 overflow-y-auto flex flex-col">
            {phase === "feedback" ? (
              <>
                {error && !feedback && <p role="alert" className="text-destructive">{error}</p>}
                {feedback && (
                  <>
                    <h2 className="text-zinc-500 text-sm">Your score</h2>
                    <p className="mt-1 mb-5 text-6xl font-medium tracking-[-0.05em] tabular-nums">
                      {feedback.score}<span className="text-xl tracking-normal text-zinc-400"> / 10</span>
                    </p>
                    <div className="shrink-0"><ScoreMeter score={feedback.score} /></div>
                    {feedback.strengths_text || feedback.gaps_text ? (
                      <div className="mt-7 space-y-6">
                        <div><h3 className="font-medium mb-1.5">Strong</h3><p className="text-zinc-600 leading-relaxed whitespace-pre-line">{feedback.strengths_text}</p></div>
                        <div><h3 className="font-medium mb-1.5">Improve</h3><p className="text-zinc-600 leading-relaxed whitespace-pre-line">{feedback.gaps_text}</p></div>
                      </div>
                    ) : (
                      <p className="mt-7 text-zinc-600">
                        Want to know what was strong and what to improve?{" "}
                        <Link href="/pricing" className="text-primary underline underline-offset-4">Upgrade for full feedback</Link>
                      </p>
                    )}
                    {scored && (
                      <section className="mt-8 border-t border-zinc-200 pt-6">
                        <h3 className="text-sm text-primary mb-2">The question</h3>
                        <p className="text-lg font-medium tracking-[-0.01em] leading-snug whitespace-pre-line break-words">{scored.prompt_text}</p>
                        <Conversation turns={turns} coding={scored.type === "coding"} />
                      </section>
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-medium">Your answer</h2>
                  <button type="button" onClick={() => setTyping(false)} aria-label="Close" className="grid place-items-center w-11 h-11 -mr-3 -my-2 text-zinc-500 hover:text-foreground"><X className="w-5 h-5" /></button>
                </div>
                <p className="mb-4 text-zinc-600 leading-snug"><span className="text-primary font-medium">Ash </span>{question}</p>
                <textarea
                  value={answer}
                  onChange={(e) => onAnswer(e.target.value)}
                  readOnly={voice.listening || busy}
                  autoFocus
                  aria-label="Your answer"
                  placeholder="Type here, or fix anything the mic got wrong."
                  className="flex-1 min-h-[8rem] w-full resize-none rounded-xl bg-background p-4 leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-primary placeholder:text-zinc-400"
                />
              </>
            )}
          </aside>
        )}
      </div>

      {(voice.problem || camera.problem || (voiceState === "failed" && answering) || (error && answering && !editor)) && (
        <p role="alert" className="pt-3 px-4 text-sm text-center text-destructive">
          {error ?? voice.problem ?? camera.problem ?? "Ash's voice didn't load. Read the question, or press repeat."}
        </p>
      )}

      <footer className="relative shrink-0 grid sm:grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3">
        <p className="hidden sm:block text-sm text-zinc-500 truncate tabular-nums">{formatTime(seconds)}<span className="mx-2.5 text-zinc-300">|</span>{title}</p>

        <div className="flex items-center justify-center gap-2.5 sm:gap-3 order-2 sm:order-none">
          <button type="button" onClick={toggleMic} disabled={!canSpeak} aria-pressed={voice.listening} aria-label="Microphone" title="Microphone" className={cn(round, voice.listening ? lit : yourTurn ? "bg-primary text-primary-foreground hover:opacity-85" : quiet)}>
            {voice.listening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>
          <button type="button" onClick={camera.toggle} aria-pressed={!!camera.stream} aria-label="Camera" title="Camera" className={cn(round, camera.stream ? lit : quiet)}>
            {camera.stream ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>
          <button type="button" onClick={() => setCaptions((c) => !c)} aria-pressed={captions} aria-label="Captions" title="Captions" className={cn(round, captions ? lit : quiet)}>
            {captions ? <Captions className="w-5 h-5" /> : <CaptionsOff className="w-5 h-5" />}
          </button>
          <button type="button" onClick={() => setTyping((t) => !t)} disabled={!answering || !!editor} aria-pressed={typing} aria-label="Type your answer" title="Type your answer" className={cn(round, typing ? lit : quiet)}>
            <Keyboard className="w-5 h-5" />
          </button>
          <button type="button" onClick={repeat} disabled={!answering || busy || voiceState === "loading" || speaking} aria-label="Repeat the question" title="Repeat the question" className={cn(round, quiet)}>
            <RotateCcw className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => setLeaving((l) => !l)} aria-expanded={leaving} aria-label="End interview" title="End interview" className={cn(round, "w-14 bg-red-600 text-white hover:bg-red-700")}>
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>

        <div className="flex justify-center sm:justify-end gap-3">
          {answering && answer.trim() && <Button size="lg" onClick={submit} disabled={busy}>{busy ? "One moment" : "Finish answer"}</Button>}
          {phase === "feedback" && (isLast
            ? <Button size="lg" onClick={onEnd}>End and review</Button>
            : <Button size="lg" onClick={onNext}>Next question</Button>)}
        </div>

        {leaving && (
          <div role="dialog" aria-label="End interview" className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 rounded-2xl border border-zinc-200 bg-background p-5 text-center">
            <p className="font-medium">End the interview?</p>
            <p className="mt-1 mb-4 text-sm text-zinc-500">{answering ? "This question won't be scored." : "You'll see your review next."}</p>
            <div className="flex justify-center gap-2">
              <Button variant="outline" onClick={() => setLeaving(false)}>Stay</Button>
              <Button variant="destructive" onClick={() => { voice.cancel(); stopSpeaking(); onEnd(); }}>End</Button>
            </div>
          </div>
        )}
      </footer>
    </main>
  );
}
