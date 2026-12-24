// app/api/speak/route.ts
// Returns a question read aloud in a natural AI voice, as an MP3.
import { NextRequest, NextResponse } from "next/server";
import { createSpeech } from "@/lib/anthropic";
import { denyUnlessSessionOwner } from "@/lib/auth";
import { isSignedText } from "@/lib/signed-text";
import { getSupabaseServerClient } from "@/lib/supabase";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const { sessionId, text, signature } = await req.json();
    if (typeof sessionId !== "string" || typeof text !== "string" || typeof signature !== "string") {
      return NextResponse.json({ error: "Missing text." }, { status: 400 });
    }

    const denied = await denyUnlessSessionOwner(req, getSupabaseServerClient(), sessionId);
    if (denied) return denied;

    if (!isSignedText(sessionId, text, signature)) {
      return NextResponse.json({ error: "This text can't be read aloud." }, { status: 403 });
    }

    const audio = await createSpeech(text.replace(/[`*]/g, ""));
    return new NextResponse(audio, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    console.error("speak error:", err);
    return NextResponse.json({ error: "The voice isn't available right now." }, { status: 500 });
  }
}
