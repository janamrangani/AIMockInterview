// app/api/profile/route.ts — fetch profile data (plan, active resume, session count)
import { NextRequest, NextResponse } from "next/server";
import { getBearerToken, hasPaidAccess } from "@/lib/auth";
import { getSupabaseServerClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const accessToken = getBearerToken(req);
    if (!accessToken) return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });

    const supabase = getSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser(accessToken);
    if (authErr || !user) return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });

    const [
      { data: profile },
      { data: activeResume },
      { count: sessionCount },
      { data: lastJob },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("plan, pack_expires_at, created_at")
        .eq("id", user.id)
        .single(),
      supabase
        .from("user_resumes")
        .select("filename, resume_text, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("sessions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("sessions")
        .select("company_id, custom_company_name, role, job_description, companies(name)")
        .eq("user_id", user.id)
        .not("job_description", "is", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    const paid = hasPaidAccess(profile);

    return NextResponse.json({
      email: user.email,
      plan: profile?.plan ?? "free",
      pack_expires_at: profile?.pack_expires_at ?? null,
      paid,
      // Offered again on the start page. Job descriptions are part of the paid plan.
      last_job: paid ? lastJob : null,
      resume_filename: activeResume?.filename ?? null,
      resume_text: activeResume?.resume_text ?? null,
      member_since: user.created_at,
      session_count: sessionCount ?? 0,
    });
  } catch (err) {
    console.error("profile GET error:", err);
    return NextResponse.json({ error: "Failed to load profile." }, { status: 500 });
  }
}
