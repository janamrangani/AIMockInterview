"use client";
import { useEffect, useState } from "react";
import { Loader2, Square, Volume2 } from "lucide-react";
import { speak, stopSpeaking, type Spoken } from "@/lib/speech";
import { cn } from "@/lib/utils";

const SETTING = "read-questions-aloud";

function readSetting() {
  try {
    return localStorage.getItem(SETTING) !== "off";
  } catch {
    return true;
  }
}

const control = "inline-flex items-center gap-2 min-h-[2.75rem] px-3 text-sm text-zinc-500 hover:text-foreground transition-colors";

const buttons = {
  idle: { icon: Volume2, label: "Hear the question" },
  loading: { icon: Loader2, label: "Getting the voice ready" },
  speaking: { icon: Square, label: "Stop reading" },
  failed: { icon: Volume2, label: "Voice didn't load. Try again" },
};

// Speaks the question when it appears. Give it a key per question so each one is read once.
export default function QuestionAudio({ sessionId, text, signature, getHeaders, className }: Spoken & {
  getHeaders: () => Promise<Record<string, string>>;
  className?: string;
}) {
  const [auto, setAuto] = useState(true);
  const [state, setState] = useState<keyof typeof buttons>("idle");
  const { icon: Icon, label } = buttons[state];

  function play() {
    speak({ sessionId, text, signature }, getHeaders, setState);
  }

  useEffect(() => {
    const on = readSetting();
    setAuto(on);
    if (on) play();
    return stopSpeaking;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  function toggleAuto() {
    const next = !auto;
    setAuto(next);
    if (!next) stopSpeaking();
    try {
      localStorage.setItem(SETTING, next ? "on" : "off");
    } catch {
      // Private browsing can block this. The choice then lasts for this question only.
    }
  }

  return (
    <div className={cn("flex items-center flex-wrap gap-x-2 mt-4", className)}>
      <button
        type="button"
        onClick={state === "loading" || state === "speaking" ? stopSpeaking : play}
        className={control}
      >
        <Icon aria-hidden="true" className={cn("w-4 h-4", state === "loading" && "animate-spin", state === "speaking" && "w-3.5 h-3.5")} />
        {label}
      </button>
      {/* OpenAI requires telling people that the voice is AI. */}
      <button type="button" role="switch" aria-checked={auto} aria-label="AI voice" onClick={toggleAuto} className={control}>
        AI voice {auto ? "on" : "off"}
      </button>
    </div>
  );
}
