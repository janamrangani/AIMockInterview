// lib/anthropic.ts
import OpenAI from "openai";

let _openai: OpenAI | null = null;
function getClient() {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _openai;
}

export async function callClaude(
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
