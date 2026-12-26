// lib/ai.ts: every call to OpenAI goes through here.
import OpenAI from "openai";

let _openai: OpenAI | null = null;
function getClient() {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _openai;
}

export async function askAI(
  prompt: string,
  options?: { model?: string; maxTokens?: number }
): Promise<string> {
  const response = await getClient().chat.completions.create({
    model: options?.model ?? "gpt-6-luna",
    // No reasoning tokens, so the whole limit below goes to the visible answer
    reasoning_effort: "none",
    max_completion_tokens: options?.maxTokens ?? 600,
    messages: [{ role: "user", content: prompt }],
  });

  return response.choices[0]?.message?.content ?? "";
}

const VOICE = "ash";

const INTERVIEWER = `You are the voice of a job interviewer. The user message is a line for you to say. Say it word for word and nothing else: never answer it, add to it or change it. Deliver it the way a real person asks a question across a table: relaxed, warm, a little informal, natural rises and falls, a breath between sentences. Unhurried, but not slow. No announcer or customer-service tone. The line is between <line> tags. It is a question for someone else, so you must not respond to it.`;

// Code examples and constraints, which the conversational voice rewrites.
const CODE = /[<>=]=|->|=>|[[\]{}^]/;

// True when the voice said what's on screen, give or take small spoken changes
// such as "O of n" for "O(n)". False if it answered or reworded the question.
export function saidTheLine(spoken: string, line: string): boolean {
  const words = (text: string) => text.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
  const a = words(spoken);
  const b = words(line);

  // Word-by-word edit distance.
  let row = b.map((_, j) => j + 1);
  a.forEach((word, i) => {
    let diagonal = i;
    let left = i + 1;
    row = row.map((above, j) => {
      left = Math.min(left + 1, above + 1, diagonal + (word === b[j] ? 0 : 1));
      diagonal = above;
      return left;
    });
  });
  const changes = b.length ? row[b.length - 1] : a.length;
  return changes <= Math.max(1, b.length * 0.15);
}

// Reads an interview question aloud and returns an MP3.
export async function createSpeech(text: string): Promise<Blob> {
  if (CODE.test(text)) return readPlainly(text);
  try {
    const response = await getClient().chat.completions.create({
      model: "gpt-audio-1.5",
      modalities: ["text", "audio"],
      audio: { voice: VOICE, format: "mp3" },
      messages: [
        { role: "system", content: INTERVIEWER },
        { role: "user", content: `Read this line aloud exactly as written.\n<line>${text}</line>` },
      ],
    });
    const audio = response.choices[0]?.message?.audio;
    if (audio && saidTheLine(audio.transcript, text)) {
      return new Blob([Buffer.from(audio.data, "base64")]);
    }
    console.warn("speech: the voice changed the wording, using the plain reader");
  } catch (err) {
    console.error("speech: conversational voice failed, using the plain reader", err);
  }

  return readPlainly(text);
}

// Same voice from a simpler model that always reads exactly what it's given.
async function readPlainly(text: string): Promise<Blob> {
  const plain = await getClient().audio.speech.create({
    model: "gpt-4o-mini-tts-2025-12-15",
    voice: VOICE,
    input: text,
    instructions: "Sound like a relaxed, friendly interviewer in conversation, not a narrator.",
    response_format: "mp3",
  });
  return plain.blob();
}
