"use client";
// app/reset-password/page.tsx
// Landing page for the link in the password reset email.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PASSWORD_RULES } from "@/lib/password";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Button, buttonVariants } from "@/components/ui/button";
import { field as inputClass, fieldLabel } from "@/lib/styles";
import Logo from "@/app/components/logo";
import ThemeToggle from "@/app/components/theme-toggle";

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
    <main className="flex min-h-screen flex-col items-center px-6 pb-16">
      <div className="h-14 flex items-center justify-between w-full max-w-6xl">
        <Link href="/" className="inline-flex"><Logo /></Link>
        <ThemeToggle className="-mr-2" />
      </div>

      <div className="w-full max-w-sm mt-10 sm:mt-24">
        <h1 className="text-3xl font-medium tracking-[-0.03em] mb-2">
          {status === "invalid" ? "This link doesn't work" : "Choose a new password"}
        </h1>
        <p className="text-zinc-500 mb-8 break-words">
          {status === "checking" && "Checking your link"}
          {status === "ready" && `For ${email}`}
          {status === "invalid" && "It may have expired or already been used."}
        </p>

        {status === "invalid" && (
          <Link href="/login?mode=forgot" className={buttonVariants({ size: "lg", className: "w-full" })}>
            Get a new link
          </Link>
        )}

        {status === "ready" && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="password" className={fieldLabel}>New password</label>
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
            <div>
              <label htmlFor="confirm" className={fieldLabel}>Type it again</label>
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

            {error && <p role="alert" className="text-destructive">{error}</p>}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "Saving" : "Save password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
