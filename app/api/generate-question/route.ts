// app/api/generate-question/route.ts
import { NextRequest, NextResponse } from "next/server";
import { askAI } from "@/lib/ai";
import { buildQuestionGenPrompt, QUESTION_TYPES } from "@/lib/prompts";
import { denyUnlessSessionOwner } from "@/lib/auth";
import { interviewLimit } from "@/lib/limits";
import { pronounce } from "@/lib/pronounce";
import { signText } from "@/lib/signed-text";
import { getSupabaseServerClient } from "@/lib/supabase";

// Every question costs money to write and speak. The pricing page states this limit.
const MAX_QUESTIONS = 10;

const GENERIC_STYLE_NOTES =
  "General professional interview. Behavioral questions follow the STAR format focusing on impact, ownership, collaboration, and problem-solving. Technical questions cover the hard skills, tools and knowledge the role needs day to day. Coding questions cover algorithms and data structures appropriate to the role level.";

export async function POST(req: NextRequest) {
  try {
    const { sessionId, companyId, role, type, previousQuestions, customCompanyName } =
      await req.json();
    if (!QUESTION_TYPES.includes(type)) {
      return NextResponse.json({ error: "Pick a type of question." }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const denied = await denyUnlessSessionOwner(req, supabase, sessionId);
    if (denied) return denied;

    const { data: owner, error: ownerError } = await supabase
      .from("sessions")
      .select("user_id, job_description")
      .eq("id", sessionId)
      .single();
    if (ownerError) throw ownerError;

    const [{ data: profile }, { count, error: countError }] = await Promise.all([
      supabase.from("profiles").select("plan, pack_started_at, pack_expires_at").eq("id", owner.user_id).maybeSingle(),
      supabase.from("questions").select("id", { count: "exact", head: true }).eq("session_id", sessionId),
    ]);
    // Without a count we can't check the limit, so don't write a question.
    if (countError || count === null) throw countError ?? new Error("No question count");

    const isAdmin = profile?.plan === "admin";
    if (!isAdmin && count >= MAX_QUESTIONS) {
      return NextResponse.json(
        { error: `That was all ${MAX_QUESTIONS} questions for this interview. End it to see your review.`, isLast: true },
        { status: 403 }
      );
    }

    // Starting an interview is free. The first question is what uses one up.
    const limit = await interviewLimit(supabase, owner.user_id, profile, sessionId);
    if (limit) return NextResponse.json({ error: limit.message }, { status: 403 });

    let company: { name: string; interview_style_notes: string } | null = null;

    if (customCompanyName) {
      company = { name: customCompanyName, interview_style_notes: GENERIC_STYLE_NOTES };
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

    // The user's active resume is their most recent upload
    const { data: resumeRow } = await supabase
      .from("user_resumes")
      .select("resume_text")
      .eq("user_id", owner.user_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const prompt = buildQuestionGenPrompt(
      company,
      role,
      type,
      previousQuestions ?? [],
      resumeRow?.resume_text,
      owner.job_description
    );
    const questionText = await askAI(prompt, { maxTokens: 400 });

    // Persist the question
    const { data: question, error: insertError } = await supabase
      .from("questions")
      .insert({
        session_id: sessionId,
        type,
        prompt_text: questionText.trim(),
        order_index: (previousQuestions?.length ?? 0) + 1,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({
      question,
      signature: signText(sessionId, question.prompt_text),
      said: pronounce(question.prompt_text),
      isLast: !isAdmin && count + 1 >= MAX_QUESTIONS,
    });
  } catch (err) {
    console.error("generate-question error:", err);
    return NextResponse.json(
      { error: "Failed to generate question" },
      { status: 500 }
    );
  }
}
