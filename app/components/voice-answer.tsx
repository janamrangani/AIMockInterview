"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSound, onSoundChange, stopSpeaking } from "@/lib/speech";
import VoiceLine from "@/app/components/voice-line";

// ── Speech to text, plus the sound level that moves the line ──────────────────

export function useVoice(onText: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<{ stream: MediaStream; context: AudioContext } | null>(null);

  useEffect(() => {
    setSupported("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  }, []);

  const closeAudio = useCallback(() => {
    audioRef.current?.stream.getTracks().forEach((t) => t.stop());
    audioRef.current?.context.close();
    audioRef.current = null;
    setAnalyser(null);
  }, []);

  // Only measures loudness, inside the browser. Nothing is recorded or sent by this part.
  const openAudio = useCallback(async (recognition: unknown) => {
    // Phones let one thing use the microphone at a time, and speech to text needs it more.
    if (window.matchMedia("(pointer: coarse)").matches || !navigator.mediaDevices) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (recognitionRef.current !== recognition) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const context = new AudioContext();
      const node = context.createAnalyser();
      node.fftSize = 2048;
      context.createMediaStreamSource(stream).connect(node);
      audioRef.current = { stream, context };
      setAnalyser(node);
    } catch {
      // The line falls back to its own movement.
    }
  }, []);

  // quietly: started by the page, not by a tap, so a browser refusing it is not worth a message.
  const start = useCallback((existingText: string, quietly = false) => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition || recognitionRef.current) return;
    // Otherwise the microphone would hear the question being read out.
    stopSpeaking();

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    // Add to what is already there, so pausing or typing first loses nothing.
    let finished = existingText.trim() ? existingText.trimEnd() + " " : "";

    recognition.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript.trim();
        if (e.results[i].isFinal) finished += text + " ";
        else interim += text + " ";
      }
      onText(finished + interim);
    };
    recognition.onerror = (e: any) => {
      if (quietly) return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setProblem("Your browser is blocking the microphone. Allow it for this site, or type your answer below.");
      } else if (e.error === "audio-capture") {
        setProblem("No microphone found. Plug one in, or type your answer below.");
      } else if (e.error !== "no-speech" && e.error !== "aborted") {
        setProblem("Speech to text isn't working in this browser. Try Chrome or Safari, or type your answer below.");
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setListening(false);
      closeAudio();
    };

    setProblem(null);
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setProblem("The microphone couldn't start. Try again, or type your answer below.");
      return;
    }
    setListening(true);
    openAudio(recognition);
  }, [onText, openAudio, closeAudio]);

  // Lets the last few words arrive before it ends.
  const pause = useCallback(() => recognitionRef.current?.stop(), []);

  // Ends at once and ignores anything still on its way.
  const cancel = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      recognition.onresult = null;
      recognition.abort();
    }
    setListening(false);
    closeAudio();
  }, [closeAudio]);

  // Never leave the microphone on after leaving the question.
  useEffect(() => cancel, [cancel]);

  return { supported, listening, analyser, problem, start, pause, cancel };
}

export function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// ── Answer area ───────────────────────────────────────────────────────────────

export default function VoiceAnswer({ value, onChange, onSubmit, busy, error, hint }: {
  value: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
  busy: boolean;
  error: string | null;
  hint: string;
}) {
  const voice = useVoice(onChange);
  const interviewer = useSyncExternalStore(onSoundChange, getSound, () => null);
  const [seconds, setSeconds] = useState(0);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const hasAnswer = !!value.trim();

  useEffect(() => {
    if (!voice.listening) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [voice.listening]);

  // Grow with the answer instead of scrolling inside a small box.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [value]);

  function submit() {
    voice.cancel();
    stopSpeaking();
    onSubmit();
  }

  const status = busy
    ? "Reading your answer"
    : voice.listening
    ? `Listening, ${formatTime(seconds)}`
    : interviewer
    ? "Interviewer speaking"
    : !voice.supported
    ? "Type your answer below"
    : hasAnswer
    ? "Paused"
    : "Ready when you are";

  return (
    <div className="flex flex-col items-center">
      <VoiceLine
        active={voice.listening || !!interviewer}
        analyser={voice.listening ? voice.analyser : interviewer?.meter}
        className="my-8 sm:my-10"
      />
      <p className="text-zinc-500 tabular-nums mb-7">{status}</p>

      <div className="flex items-center justify-center gap-3 flex-wrap">
        {(hasAnswer || voice.listening || !voice.supported) && (
          <Button onClick={submit} disabled={!hasAnswer || busy} size="lg">
            Finish answer
          </Button>
        )}
        {voice.supported && !busy && (
          voice.listening ? (
            <Button onClick={voice.pause} variant="outline" size="lg">Pause</Button>
          ) : (
            <Button
              onClick={() => voice.start(value)}
              variant={hasAnswer ? "outline" : "default"}
              size="lg"
              className="gap-2"
            >
              <Mic className="w-4 h-4" />
              {hasAnswer ? "Keep speaking" : "Start speaking"}
            </Button>
          )
        )}
      </div>

      {(voice.problem || error) && (
        <p role="alert" className="text-sm text-destructive mt-5 max-w-md text-center">{error ?? voice.problem}</p>
      )}

      <textarea
        ref={boxRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        readOnly={voice.listening || busy}
        aria-label="Your answer"
        placeholder={voice.supported ? `Your words appear here. ${hint}` : hint}
        rows={4}
        className="w-full mt-10 mb-6 p-5 sm:p-6 rounded-3xl border border-zinc-100 bg-card resize-none overflow-hidden text-lg leading-relaxed placeholder:text-zinc-400 outline-none focus-visible:outline-none focus:border-primary transition-colors"
      />
    </div>
  );
}
