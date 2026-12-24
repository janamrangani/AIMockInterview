"use client";
import { useEffect, useRef } from "react";
import type { Meter } from "@/lib/speech";
import { cn } from "@/lib/utils";

const BARS = 57;

// The same "random" number for the same input, so server and browser draw the same line.
function random(n: number) {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

// Random, but gliding from one value to the next instead of jumping.
function drift(t: number, seed: number) {
  const step = Math.floor(t);
  const f = t - step;
  const ease = f * f * (3 - 2 * f);
  return random(step + seed) * (1 - ease) + random(step + 1 + seed) * ease;
}

// Only the outer few bars shrink, so the line fades out instead of being cut off.
const EDGE = Array.from({ length: BARS }, (_, i) => Math.min(1, 0.25 + Math.min(i, BARS - 1 - i) * 0.11));
const REST = EDGE.map((e, i) => (0.04 + 0.17 * e * random(i + 1) ** 1.5).toFixed(3));

// Stands in for a voice when there is no real sound to follow: words, syllables and short pauses.
function pretendVoice(ms: number, i: number) {
  const t = ms / 1000 - i * 0.014;
  const phrase = Math.min(1, Math.max(0.22, drift(t * 0.8, 900) * 2.6 - 0.55));
  const syllable = 0.25 + 0.75 * drift(t * 5, 300);
  const own = drift(ms / 170 + random(i) * 9, i * 53);
  return phrase * syllable * (0.12 + 1.1 * own ** 1.6);
}

/** The line that moves with a voice. Given a microphone or a recording, each bar is a real slice of the sound. */
export default function VoiceLine({ active, analyser, className }: {
  active: boolean;
  analyser?: Meter | null;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bars = Array.from(ref.current?.children ?? []) as HTMLElement[];
    const rest = () => bars.forEach((b, i) => { b.style.transform = `scaleY(${REST[i]})`; });
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      rest();
      return;
    }

    const samples = analyser ? new Uint8Array(analyser.fftSize) : null;
    const heights: number[] = new Array(BARS).fill(0);
    let frame = 0;
    let last = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 32) return;
      last = now;

      if (analyser && samples) analyser.getByteTimeDomainData(samples);
      const slice = samples ? Math.floor(samples.length / BARS) : 0;

      bars.forEach((b, i) => {
        let target = 0;
        if (samples) {
          for (let j = i * slice; j < (i + 1) * slice; j++) target = Math.max(target, Math.abs(samples[j] - 128) / 128);
          target = Math.min(1, target * 2.5);
        } else {
          target = Math.min(1, pretendVoice(now, i));
        }
        // Rise quickly, settle slowly, the way a sound meter does.
        heights[i] += (target - heights[i]) * (target > heights[i] ? 0.55 : 0.16);
        b.style.transform = `scaleY(${Math.max(0.04, heights[i] * EDGE[i]).toFixed(3)})`;
      });
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); rest(); };
  }, [active, analyser]);

  return (
    <div ref={ref} aria-hidden="true" className={cn("flex items-center justify-center gap-[2px] sm:gap-1 h-24", className)}>
      {REST.map((r, i) => (
        <span key={i} className="w-[3px] h-full rounded-full bg-primary" style={{ transform: `scaleY(${r})` }} />
      ))}
    </div>
  );
}
