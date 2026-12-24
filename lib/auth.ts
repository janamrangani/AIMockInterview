// lib/auth.ts
import { NextRequest, NextResponse } from "next/server";
import type { getSupabaseServerClient } from "@/lib/supabase";

// Reads the token from "Authorization: Bearer <token>".
// Never pass tokens in the URL: URLs end up in server logs and browser tools.
export function getBearerToken(req: NextRequest): string | null {
  const match = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

// Checks that the caller is signed in and owns this interview session (and, if
// given, that the question belongs to it). Returns the error response to send
// back, or null when the request is allowed.
export async function denyUnlessSessionOwner(
  req: NextRequest,
  supabase: ReturnType<typeof getSupabaseServerClient>,
  sessionId: unknown,
  questionId?: unknown
): Promise<NextResponse | null> {
  const token = getBearerToken(req);
  const { data: { user } } = token
    ? await supabase.auth.getUser(token)
    : { data: { user: null } };
  if (!user) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }

  const { data: session } = await supabase
    .from("sessions")
    .select("id")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!session) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  if (questionId !== undefined) {
    const { data: question } = await supabase
      .from("questions")
      .select("id")
      .eq("id", questionId)
      .eq("session_id", session.id)
      .maybeSingle();
    if (!question) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }
  }

  return null;
}

// Admins, and packs that haven't expired, get follow-ups and written feedback.
export function hasPaidAccess(
  profile: { plan: string | null; pack_expires_at: string | null } | null
): boolean {
  if (profile?.plan === "admin") return true;
  return (
    profile?.plan === "pack" &&
    !!profile.pack_expires_at &&
    new Date(profile.pack_expires_at) > new Date()
  );
}
