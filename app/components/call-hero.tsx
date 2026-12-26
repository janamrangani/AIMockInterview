"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play, RotateCcw } from "lucide-react";
import Interviewer from "@/app/components/interviewer";
import VoiceLine from "@/app/components/voice-line";
import { makeTrack, type SaidWord, type Track } from "@/lib/lip-sync";
import { SILENCE, createMeter, readSamples, type Meter } from "@/lib/speech";
import { cn } from "@/lib/utils";

const QUESTION = "Tell me about a time you had to give someone difficult feedback. How did you go about it?";
const RECORDING = "/interviewer/question.mp3";
const ANSWER = "A teammate kept merging code without tests. I met them one on one, showed two bugs it had caused, and we agreed on a short checklist.".split(" ");
// The sounds in the question, for his lips. Made with lib/pronounce.ts.
const SAID: SaidWord[] = [["T EH L",0],["M IY",0],["AH B AW T",0],["AH",0],["T AY M",0],["Y UW",0],["HH AE D",0],["T UW",0],["G IH V",0],["S AH M W AH N",0],["D IH F AH K AH L T",0],["F IY D B AE K",2],["HH AW",0],["D IH D",0],["Y UW",0],["G OW",0],["AH B AW T",0],["IH T",2]];


/** The top of the home page. Press play and Ash asks a question. His moving version loads only then. */
export default function CallHero() {
  const [state, setState] = useState<"still" | "connecting" | "speaking" | "asked">("still");
  const [voice, setVoice] = useState<{ track: Track; meter: Meter } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const ready = useRef<(() => void) | null>(null);
  // Goes up with every press and when the page closes, so an old press that is still loading knows to stop.
  const call = useRef(0);
  // How many words of the example answer are showing. All of them until the call is played.
  const [words, setWords] = useState(ANSWER.length);
  const inCall = state === "speaking" || state === "asked";

  useEffect(() => () => {
    call.current++;
    audioRef.current?.pause();
  }, []);

  // Once he has asked, the example answer appears word by word, then its score.
  useEffect(() => {
    if (state !== "asked") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setWords(ANSWER.length);
      return;
    }
    let n = 0;
    const timer = setInterval(() => {
      setWords(++n);
      if (n >= ANSWER.length) clearInterval(timer);
    }, 190);
    return () => clearInterval(timer);
  }, [state]);

  async function play() {
    setWords(0);
    const id = ++call.current;
    const audio = (audioRef.current ??= new Audio());
    // Phones only allow sound that begins with a tap, so begin with silence while he loads.
    audio.onended = null;
    audio.src = SILENCE;
    audio.play().catch(() => {});
    try {
      if (!inCall) {
        const moving = new Promise<void>((resolve) => { ready.current = resolve; });
        setState("connecting");
        await moving;
      }
      if (!voice) {
        const samples = await readSamples(await (await fetch(RECORDING)).blob());
        if (samples) setVoice({ track: makeTrack(samples, SAID), meter: createMeter(audio, samples) });
      }
      if (call.current !== id) return;
      audio.onended = () => setState("asked");
      audio.src = RECORDING;
      await audio.play();
      if (call.current === id) setState("speaking");
    } catch {
      // Without sound, the question is still there to read.
      if (call.current === id) setState("asked");
    }
  }

  // From the button at the top: bring the call into view, then start it.
  function meet() {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    windowRef.current?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    if (state === "still" || state === "asked") play();
  }

  return (
    <section className="relative px-4 sm:px-6 pt-12 sm:pt-14 pb-16 bg-gradient-to-b from-zinc-100 to-background">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-[2.75rem] sm:text-6xl font-medium tracking-[-0.045em] leading-[1.06] pb-1 bg-gradient-to-r from-foreground to-zinc-500 bg-clip-text text-transparent">
          Your next interviewer is waiting
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-balance text-lg leading-relaxed text-zinc-500">
          Practice job interviews on video with Ash, your AI interviewer. He asks real questions, pushes back, then tells you what to fix.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/login" className="glossy h-14 px-8 rounded-2xl text-lg">Try free</Link>
          <button type="button" onClick={meet} className="inline-flex items-center gap-2.5 h-14 px-6 rounded-2xl border border-zinc-200 bg-card text-lg font-medium hover:bg-zinc-50 transition-colors">
            <Play aria-hidden="true" className="w-4 h-4 fill-current" />Meet Ash
          </button>
        </div>
        <p className="mt-6 text-sm text-zinc-500">
          2 free interviews a month, or{" "}
          <Link href="/pricing" className="text-foreground underline underline-offset-4">get 5 for $17</Link>
        </p>
      </div>

      {/* The call, in a window. */}
      <div className="relative max-w-6xl mx-auto mt-12 rounded-3xl sm:rounded-[2rem] overflow-hidden p-3 sm:p-10 bg-[radial-gradient(circle_at_12%_0%,#dcebff,transparent_48%),radial-gradient(circle_at_92%_12%,#8fd0ff,transparent_45%),radial-gradient(circle_at_78%_100%,#2f56e8,transparent_58%),linear-gradient(160deg,#a9c8ff,#5b8bf5)]">
        <div ref={windowRef} className="dark relative max-w-5xl mx-auto rounded-2xl overflow-hidden bg-background text-foreground shadow-2xl shadow-black/50 ring-1 ring-white/10">
          <div className="flex items-center h-10 px-4 text-xs text-zinc-500">
            <span aria-hidden="true" className="flex gap-1.5 w-16"><i className="w-2.5 h-2.5 rounded-full bg-zinc-200" /><i className="w-2.5 h-2.5 rounded-full bg-zinc-200" /><i className="w-2.5 h-2.5 rounded-full bg-zinc-200" /></span>
            <span className="flex-1 text-center">Mock interview</span>
            <span className="w-16" />
          </div>

          <div className="grid md:grid-cols-[1.35fr_1fr] gap-2 px-2">
            <div className="relative h-[19rem] sm:h-[27rem] rounded-xl overflow-hidden bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/interviewer/poster.jpg" alt="Ash, an animated AI interviewer in a navy blazer, on a video call" className="absolute inset-0 w-full h-full object-cover object-[50%_4%]" />
              {state !== "still" && (
                <div className={cn("absolute inset-0 transition-opacity duration-500", inCall ? "opacity-100" : "opacity-0")}>
                  <Interviewer audio={audioRef.current} track={state === "speaking" ? voice?.track ?? null : null} listening={state === "asked"} poster="/interviewer/poster.jpg" onReady={() => ready.current?.()} />
                </div>
              )}
              <p className="absolute left-3 top-3 rounded-lg bg-background/70 px-2.5 py-1 text-xs">Ash, AI interviewer</p>
              {state !== "connecting" && (
                <p className="absolute inset-x-3 bottom-3 mx-auto w-fit max-w-md rounded-xl bg-background/85 px-3.5 py-2.5 text-sm sm:text-base leading-snug">
                  <span className="text-primary font-medium">Ash </span>{QUESTION}
                </p>
              )}
            </div>

            <div className="relative flex flex-col justify-between gap-5 rounded-xl bg-card p-4 pt-14 sm:p-6 sm:pt-16">
              <p className="absolute left-3 top-3 rounded-lg bg-background/70 px-2.5 py-1 text-xs">You, example answer</p>
              {words === 0 && <p className="absolute inset-0 grid place-items-center text-sm text-zinc-500">Listening to the question</p>}
              {/* Every word is always there, so nothing jumps as they appear. */}
              <p className="text-base sm:text-lg leading-relaxed">
                {ANSWER.map((w, i) => (
                  <span key={i} className={cn("transition-opacity duration-200", i < words ? "opacity-100" : "opacity-0")}>{w} </span>
                ))}
              </p>
              <div className={cn("rounded-xl border border-zinc-200 bg-zinc-50 p-4 transition duration-500", words >= ANSWER.length ? "opacity-100" : "opacity-0 translate-y-3")}>
                <p className="text-4xl font-medium tracking-[-0.04em] leading-none">7<span className="text-base tracking-normal text-zinc-400"> / 10</span></p>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600"><span className="font-medium text-foreground">Strong:</span> specific, with real examples.</p>
                <p className="text-sm leading-relaxed text-zinc-600"><span className="font-medium text-foreground">Next time:</span> say what changed afterwards. Did the bugs stop?</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4">
            {/* Moves with his real voice while he speaks. */}
            <VoiceLine active={state !== "asked"} analyser={state === "speaking" ? voice?.meter : null} className="h-10 sm:pl-2" />
            <div className="flex gap-2.5">
              {state === "asked" ? (
                <>
                  <button type="button" onClick={play} className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-zinc-200 text-[15px] font-medium hover:bg-zinc-50 transition-colors"><RotateCcw aria-hidden="true" className="w-4 h-4" />Replay</button>
                  <Link href="/login" className="glossy h-11 px-5 rounded-xl text-[15px]">Your turn, free</Link>
                </>
              ) : (
                <button type="button" onClick={play} disabled={state !== "still"} className="glossy h-11 min-w-[9.5rem] px-5 rounded-xl text-[15px]">
                  {state === "still" && <Play aria-hidden="true" className="w-4 h-4 fill-current" />}
                  {state === "still" ? "Meet Ash" : state === "connecting" ? "Connecting" : "Speaking"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
