// app/api/sessions/route.ts
// Creates a new session, if the plan allows another interview.
import { NextRequest, NextResponse } from "next/server";
import { hasPaidAccess } from "@/lib/auth";
import { interviewLimit } from "@/lib/limits";
import { getSupabaseServerClient } from "@/lib/supabase";

// Long enough for any real job post. It's sent to the AI with every question.
const MAX_JOB_DESCRIPTION = 10000;

export async function POST(req: NextRequest) {
  try {
    const { companyId, role, accessToken, customCompanyName, jobDescription } = await req.json();

    if (!companyId || !role?.trim() || !accessToken) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();

    // Verify the user from their access token
    const { data: { user }, error: authErr } = await supabase.auth.getUser(accessToken);
    if (authErr || !user) {
      return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
    }

    // Fetch or bootstrap the user's profile
    let { data: profile } = await supabase
      .from("profiles")
      .select("plan, pack_started_at, pack_expires_at")
      .eq("id", user.id)
      .single();

    if (!profile) {
      // Profile may not exist yet (pre-trigger users) — create it now
      const { data: newProfile } = await supabase
        .from("profiles")
        .insert({ id: user.id })
        .select("plan, pack_started_at, pack_expires_at")
        .single();
      profile = newProfile;
    }

    const plan = profile?.plan ?? "free";

    const job = typeof jobDescription === "string" ? jobDescription.trim() : "";
    if (job.length > MAX_JOB_DESCRIPTION) {
      return NextResponse.json(
        { error: "job_too_long", message: "That job description is too long. Paste just the duties and requirements." },
        { status: 400 }
      );
    }
    // An expired pack gets its own message further down.
    if (job && plan !== "pack" && !hasPaidAccess(profile)) {
      return NextResponse.json(
        { error: "job_needs_pack", message: "Job descriptions are part of the Interview Pack." },
        { status: 403 }
      );
    }

    const newSession = {
      user_id: user.id,
      company_id: companyId,
      role: role.trim(),
      custom_company_name: customCompanyName ?? null,
      job_description: job || null,
    };

    const limit = await interviewLimit(supabase, user.id, profile);
    if (limit) return NextResponse.json(limit, { status: 403 });

    // Insert the session
    const { data: session, error: insertErr } = await supabase
      .from("sessions")
      .insert(newSession)
      .select()
      .single();

    if (insertErr) throw insertErr;

    return NextResponse.json({ session });
  } catch (err) {
    console.error("sessions POST error:", err);
    return NextResponse.json({ error: "Failed to create session." }, { status: 500 });
  }
}
