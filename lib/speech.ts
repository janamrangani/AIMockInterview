// Plays interview questions read by the AI voice from /api/speak.

import { makeTrack, type SaidWord, type Track } from "@/lib/lip-sync";

// said: the sounds in the text, needed only when the interviewer is on video.
export type Spoken = { sessionId: string; text: string; signature: string; said?: SaidWord[] };
type State = "idle" | "loading" | "speaking" | "failed";

// What the voice line needs in order to follow a sound. A microphone's AnalyserNode fits this too.
export type Meter = Pick<AnalyserNode, "fftSize" | "getByteTimeDomainData">;
type Recording = { url: string; samples: Float32Array | null; track?: Track };
// track: what the interviewer's mouth does during this recording.
export type Sound = { meter: Meter | null; audio: HTMLAudioElement; track: Track | null };

// A very short silence, used to get permission to play sound.
export const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

// One player for the whole page: phones only trust the player that was used during a tap.
let player: HTMLAudioElement | null = null;
let current: { report: (state: State) => void } | null = null;

// Finished recordings, so hearing a question again is instant and costs nothing.
const recordings = new Map<string, Promise<Recording>>();

// The sound playing now, if any. meter is null when the recording couldn't be read.
let sound: Sound | null = null;
const listeners = new Set<() => void>();

function setSound(next: typeof sound) {
  sound = next;
  listeners.forEach((listener) => listener());
}

export const getSound = () => sound;

export function onSoundChange(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const SAMPLE_RATE = 48000;

// The recording as raw sound, so the voice line can follow it without touching playback.
export async function readSamples(blob: Blob): Promise<Float32Array | null> {
  try {
    const context = new OfflineAudioContext(1, 1, SAMPLE_RATE);
    const samples = (await context.decodeAudioData(await blob.arrayBuffer())).getChannelData(0);
    // Bring the loudest moment to about the level of someone speaking near a microphone.
    let peak = 0;
    for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    return peak ? samples.map((sample) => (sample * 0.45) / peak) : null;
  } catch {
    return null;
  }
}

// Hands over the slice of sound that is being heard right now.
export function createMeter(audio: HTMLAudioElement, samples: Float32Array): Meter {
  return {
    fftSize: 2048,
    getByteTimeDomainData(out) {
      const start = Math.floor(audio.currentTime * SAMPLE_RATE) - out.length;
      for (let i = 0; i < out.length; i++) out[i] = 128 + (samples[start + i] ?? 0) * 128;
    },
  };
}

function getPlayer() {
  return (player ??= new Audio());
}

function getRecording(spoken: Spoken, getHeaders: () => Promise<Record<string, string>>) {
  const saved = recordings.get(spoken.signature);
  if (saved) return saved;

  const recording = (async (): Promise<Recording> => {
    const res = await fetch("/api/speak", {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify({ sessionId: spoken.sessionId, text: spoken.text, signature: spoken.signature }),
    });
    if (!res.ok) throw new Error("No recording");
    const blob = await res.blob();
    return { url: URL.createObjectURL(blob), samples: await readSamples(blob) };
  })();
  recordings.set(spoken.signature, recording);
  recording.catch(() => recordings.delete(spoken.signature));
  return recording;
}

export async function speak(
  spoken: Spoken,
  getHeaders: () => Promise<Record<string, string>>,
  report: (state: State) => void
) {
  stopSpeaking();
  const reading = { report };
  current = reading;
  const finish = (state: State) => {
    if (current !== reading) return;
    current = null;
    setSound(null);
    report(state);
  };

  report("loading");
  try {
    const recording = await getRecording(spoken, getHeaders);
    const { url, samples } = recording;
    // Stopped, or already answering, while the recording was being made.
    if (current !== reading) return;
    if (spoken.said?.length && samples) recording.track ??= makeTrack(samples, spoken.said);
    const audio = getPlayer();
    audio.onended = () => finish("idle");
    audio.onerror = () => finish("failed");
    audio.src = url;
    await audio.play();
    if (current !== reading) return;
    setSound({ meter: samples && createMeter(audio, samples), audio, track: recording.track ?? null });
    report("speaking");
  } catch (err) {
    // The browser wants a tap first, so just offer the button.
    finish(err instanceof DOMException && err.name === "NotAllowedError" ? "idle" : "failed");
  }
}

export function stopSpeaking() {
  const reading = current;
  current = null;
  player?.pause();
  setSound(null);
  reading?.report("idle");
}

// Phones only allow sound that begins with a tap. The question arrives a moment
// after the tap, so a silent clip during the tap gets permission early.
export function allowSpeech() {
  const audio = getPlayer();
  audio.onended = null;
  audio.onerror = null;
  audio.src = SILENCE;
  audio.play().catch(() => {});
}
