// app/api/follow-up/route.ts
import { NextRequest, NextResponse } from "next/server";
import { askAI } from "@/lib/ai";
import { buildFollowUpPrompt } from "@/lib/prompts";
import { denyUnlessSessionOwner, hasPaidAccess } from "@/lib/auth";
import { pronounce } from "@/lib/pronounce";
import { readSpeaking } from "@/lib/speaking";
import { signText } from "@/lib/signed-text";
import { getSupabaseServerClient } from "@/lib/supabase";

const MAX_FOLLOWUPS = 2;

export async function POST(req: NextRequest) {
  try {
    const { questionId, sessionId, originalQuestion, userAnswer, companyId, followUpCount, customCompanyName, speaking } =
      await req.json();

    const supabase = getSupabaseServerClient();
    const denied = await denyUnlessSessionOwner(req, supabase, sessionId, questionId ?? null);
    if (denied) return denied;

    // Save the user's answer. follow_up_index: 0 = initial, 1 = first follow-up, 2 = second.
    const spoken = readSpeaking(speaking);
    const { data: saved, error: saveError } = await supabase
      .from("answers")
      .insert({
        question_id: questionId,
        user_answer_text: userAnswer,
        follow_up_index: followUpCount,
        spoken_seconds: spoken?.seconds ?? null,
        spoken_words: spoken?.words ?? null,
      })
      .select("id")
      .single();
    if (saveError) throw saveError;

    // The answer to the last follow-up is saved above, but gets no more questions.
    if (followUpCount >= MAX_FOLLOWUPS) {
      return NextResponse.json({ followUp: null });
    }

    // Free users don't get follow-ups
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, job_description")
      .eq("id", sessionId)
      .single();
    const { data: profile } = await supabase
      .from("profiles")
      .select("plan, pack_expires_at")
      .eq("id", session?.user_id)
      .maybeSingle();
    if (!hasPaidAccess(profile)) return NextResponse.json({ followUp: null });

    let company: { name: string; interview_style_notes: string } | null = null;
    if (customCompanyName) {
      company = { name: customCompanyName, interview_style_notes: "" };
    } else {
      const { data, error } = await supabase
        .from("companies")
        .select("name, interview_style_notes")
        .eq("id", companyId)
        .single();
      if (error || !data) {
        return NextResponse.json({ error: "Company not found" }, { status: 404 });
      }
      company = data;
    }

    const prompt = buildFollowUpPrompt(
      company,
      originalQuestion,
      userAnswer,
      followUpCount,
      session?.job_description
    );
    const result = (await askAI(prompt, { maxTokens: 150 })).trim();

    const followUp = result === "NO_FOLLOWUP_NEEDED" ? null : result;

    // Keep the count on the question, and what Ash asked next on the answer that led to it
    if (followUp) {
      const [, { error: askedError }] = await Promise.all([
        supabase.from("questions").update({ follow_up_count: followUpCount + 1 }).eq("id", questionId),
        supabase.from("answers").update({ follow_up_question: followUp }).eq("id", saved.id),
      ]);
      // Only the review needs it, so carry on with the interview.
      if (askedError) console.error("follow-up not saved for the review:", askedError);
    }

    return NextResponse.json({
      followUp,
      signature: followUp && signText(sessionId, followUp),
      said: followUp && pronounce(followUp),
    });
  } catch (err) {
    console.error("follow-up error:", err);
    return NextResponse.json(
      { error: "Failed to generate follow-up" },
      { status: 500 }
    );
  }
}
