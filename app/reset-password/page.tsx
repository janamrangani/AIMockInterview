"use client";
// app/reset-password/page.tsx
// Landing page for the link in the password reset email.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PASSWORD_RULES } from "@/lib/password";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Button, buttonVariants } from "@/components/ui/button";

// Same field style as the login page
const inputClass =
  "flex h-11 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20 focus-visible:border-foreground/40 transition-all";

type Status = "checking" | "ready" | "invalid";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const checked = useRef(false);

  useEffect(() => {
    if (checked.current) return;
    checked.current = true;

    // A used or expired link comes back with an error in the URL. Read it first:
    // someone already signed in would otherwise be shown the form anyway.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("error") || hash.get("error_code")) { setStatus("invalid"); return; }

    // getSession() waits for the client to sign in using the link's token
    getSupabaseBrowserClient().auth.getSession().then(({ data: { session } }) => {
      setEmail(session?.user.email ?? "");
      setStatus(session ? "ready" : "invalid");
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const missing = PASSWORD_RULES.filter((r) => !r.pass(password)).map((r) => r.label.toLowerCase());
    if (missing.length) { setError(`Your password still needs: ${missing.join(", ")}.`); return; }
    if (password !== confirm) { setError("The passwords don't match."); return; }

    setLoading(true);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setError(error.message); setLoading(false); return; }

    // Sign out other devices, in case someone else knew the old password
    await supabase.auth.signOut({ scope: "others" });
    router.push("/dashboard");
  }

  return (
    <main className="flex min-h-screen flex-col items-center px-6 py-10 bg-white">
      <Link href="/" className="self-start font-bold text-sm tracking-tight mb-10">
        InterviewAI
      </Link>

      <div className="w-full max-w-sm sm:mt-16">
        <h1 className="text-2xl font-bold tracking-tight mb-1">
          {status === "invalid" ? "This link doesn't work." : "Choose a new password."}
        </h1>
        <p className="text-sm text-zinc-500 mb-7">
          {status === "checking" && "Checking your link…"}
          {status === "ready" && `For ${email}`}
          {status === "invalid" && "It may have expired or already been used."}
        </p>

        {status === "invalid" && (
          <Link href="/login?mode=forgot" className={buttonVariants({ size: "lg", className: "w-full" })}>
            Get a new link →
          </Link>
        )}

        {status === "ready" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium">New password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="confirm" className="text-sm font-medium">Type it again</label>
              <input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                autoComplete="new-password"
                className={inputClass}
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "…" : "Save password →"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
