// app/api/review/route.ts
// Fetches full session review data server-side (service role bypasses RLS on questions).
export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getBearerToken, hasPaidAccess } from "@/lib/auth";
import { getSupabaseServerClient } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId");
    const accessToken = getBearerToken(req);

    if (!accessToken) {
      return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
    }
    if (!sessionId) {
      return NextResponse.json({ error: "Missing params." }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();

    // Verify the user
    const { data: { user }, error: authErr } = await supabase.auth.getUser(accessToken);
    if (authErr || !user) {
      return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
    }

    // Fetch session (must belong to this user)
    const { data: session, error: sessionErr } = await supabase
      .from("sessions")
      .select("id, role, status, started_at, custom_company_name, question_count, duration_seconds, companies(name)")
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .single();

    if (sessionErr || !session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    // Fetch questions, answers, feedback in parallel
    const [{ data: questions }, { data: feedback }, { data: profile }] = await Promise.all([
      supabase
        .from("questions")
        .select("id, type, prompt_text, order_index")
        .eq("session_id", sessionId)
        .order("order_index"),
      supabase
        .from("feedback")
        .select("question_id, score, strengths_text, gaps_text")
        .eq("session_id", sessionId),
      supabase.from("profiles").select("plan, pack_expires_at").eq("id", user.id).single(),
    ]);

    const questionList = questions ?? [];

    let answers: any[] = [];
    if (questionList.length > 0) {
      const { data } = await supabase
        .from("answers")
        .select("id, question_id, user_answer_text, follow_up_index, follow_up_question, spoken_seconds, spoken_words, created_at")
        .in("question_id", questionList.map((q) => q.id))
        .order("created_at");
      answers = data ?? [];
    }

    // Free users see scores only, same as in /api/feedback
    const isPaid = hasPaidAccess(profile);
    const visibleFeedback = (feedback ?? []).map((f) =>
      isPaid ? f : { ...f, strengths_text: null, gaps_text: null }
    );

    return NextResponse.json({ session, questions: questionList, answers, feedback: visibleFeedback });
  } catch (err) {
    console.error("review GET error:", err);
    return NextResponse.json({ error: "Failed to load review." }, { status: 500 });
  }
}
