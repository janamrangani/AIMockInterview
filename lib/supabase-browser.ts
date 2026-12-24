// lib/supabase-browser.ts
import { createClient } from "@supabase/supabase-js";

// Browser-side Supabase client — safe to use in Client Components.
// Uses the anon key (not the service role key). Session is stored in localStorage.
let client: ReturnType<typeof createClient> | null = null;

export function getSupabaseBrowserClient() {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return client;
}

/**
 * Clears a sign-in the server no longer accepts, for example after signing out everywhere
 * or changing the password on another device. The caller then sends the person to /login.
 */
export async function forgetSession() {
  await getSupabaseBrowserClient().auth.signOut({ scope: "local" });
}
