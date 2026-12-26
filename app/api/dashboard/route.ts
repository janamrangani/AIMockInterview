// app/api/dashboard/route.ts
export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getBearerToken } from "@/lib/auth";
import { buildProgress, type ScoreRow } from "@/lib/progress";
import { getSupabaseServerClient } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const accessToken = getBearerToken(req);
    if (!accessToken) return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });

    const supabase = getSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser(accessToken);
    if (authErr || !user) return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });

    const [{ data: profile }, { data: sessions }] = await Promise.all([
      supabase.from("profiles").select("plan, pack_expires_at").eq("id", user.id).single(),
      supabase
        .from("sessions")
        .select("id, role, status, started_at, custom_company_name, question_count, companies(name), feedback(score)")
        .eq("user_id", user.id)
        .order("started_at", { ascending: false })
        .limit(3),
    ]);

    // Fetch all scores for the stats and progress charts
    const { data: allFeedback, error: scoresErr } = await supabase
      .from("feedback")
      .select("score, session_id, questions(type), sessions!inner(user_id, role, started_at, custom_company_name, companies(name))")
      .eq("sessions.user_id", user.id)
      .not("score", "is", null)
      .order("created_at", { ascending: false });
    if (scoresErr) throw scoresErr;

    const rows: ScoreRow[] = (allFeedback ?? []).map((f: any) => ({
      score: f.score,
      session_id: f.session_id,
      type: f.questions?.type ?? null,
      company: f.sessions.custom_company_name ?? f.sessions.companies?.name ?? "",
      role: f.sessions.role,
      started_at: f.sessions.started_at,
    }));
    const scores = rows.map((r) => r.score);

    const avgScore = scores.length
      ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length)
      : null;
    const bestScore = scores.length ? Math.max(...scores) : null;

    // Total sessions count
    const { count: totalSessions } = await supabase
      .from("sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    return NextResponse.json({
      email: user.email,
      plan: profile?.plan ?? "free",
      pack_expires_at: profile?.pack_expires_at ?? null,
      stats: {
        totalSessions: totalSessions ?? 0,
        avgScore,
        bestScore,
      },
      progress: buildProgress(rows),
      recentSessions: sessions ?? [],
    });
  } catch (err) {
    console.error("dashboard error:", err);
    return NextResponse.json({ error: "Failed to load dashboard." }, { status: 500 });
  }
}
