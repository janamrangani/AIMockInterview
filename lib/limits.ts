// lib/limits.ts: how many interviews each plan allows.
//   free plan  → max 2 interviews per calendar month
//   pack plan  → max 5 interviews total (valid 30 days from purchase)
// Counts come from interview_usage. The database adds a row when an interview gets its
// first question, and keeps it when the interview is deleted.
import type { getSupabaseServerClient } from "@/lib/supabase";

const FREE_INTERVIEWS = 2;
const PACK_INTERVIEWS = 5;
const PACK_LENGTH = 30 * 24 * 60 * 60 * 1000;

type Limit = { error: string; message: string };
type Profile = { plan: string | null; pack_started_at: string | null; pack_expires_at: string | null } | null;

/**
 * The reason this user can't go on, or null if they can.
 * Pass sessionId when an interview is already open: only the ones counted before it matter then.
 */
export async function interviewLimit(
  supabase: ReturnType<typeof getSupabaseServerClient>,
  userId: string,
  profile: Profile,
  sessionId?: string
): Promise<Limit | null> {
  const plan = profile?.plan ?? "free";
  if (plan === "admin") return null;

  let countedAt: string | null = null;
  if (sessionId) {
    const { data, error } = await supabase
      .from("interview_usage")
      .select("started_at")
      .eq("session_id", sessionId)
      .maybeSingle();
    if (error) throw error;
    countedAt = data?.started_at ?? null;
  }

  let since: Date;
  if (plan === "pack") {
    const expires = profile?.pack_expires_at ? new Date(profile.pack_expires_at) : null;
    if (!expires || expires <= new Date()) {
      // An interview that began in time may be finished.
      if (countedAt) return null;
      return { error: "pack_expired", message: "Your Interview Pack has expired. Pick up a new one to continue." };
    }
    since = profile?.pack_started_at ? new Date(profile.pack_started_at) : new Date(expires.getTime() - PACK_LENGTH);
  } else {
    since = new Date();
    since.setDate(1);
    since.setHours(0, 0, 0, 0);
  }

  let query = supabase
    .from("interview_usage")
    .select("session_id", { count: "exact" })
    .eq("user_id", userId)
    .gte("started_at", since.toISOString());
  if (countedAt) query = query.lt("started_at", countedAt);
  const { count, error } = await query.limit(1);
  // Without a count we can't check the limit, so don't go on.
  if (error || count === null) throw error ?? new Error("Could not count interviews.");

  if (plan === "pack") {
    return count >= PACK_INTERVIEWS
      ? { error: "pack_cap_reached", message: "You've used all 5 interviews in your Interview Pack." }
      : null;
  }
  return count >= FREE_INTERVIEWS
    ? { error: "free_cap_reached", message: "You've used your 2 free interviews this month. Upgrade to the Interview Pack to keep going." }
    : null;
}
