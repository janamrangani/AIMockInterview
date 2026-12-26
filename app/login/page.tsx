"use client";
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { PASSWORD_RULES } from "@/lib/password";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { field as inputClass, fieldLabel, sky } from "@/lib/styles";
import Logo from "@/app/components/logo";
import PasswordInput from "@/app/components/password-input";
import ThemeToggle from "@/app/components/theme-toggle";
import VoiceLine from "@/app/components/voice-line";

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Mode = "login" | "signup" | "forgot";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError]               = useState<string | null>(null);
  const [info, setInfo]                 = useState<string | null>(null);
  const [loading, setLoading]           = useState(false);
  const [touched, setTouched]           = useState({ email: false, password: false, confirmPassword: false });
  const router = useRouter();

  const emailValid      = EMAIL_RE.test(email);
  const passwordsMatch  = password === confirmPassword;
  const pwRules         = useMemo(() => PASSWORD_RULES.map((r) => ({ ...r, ok: r.pass(password) })), [password]);
  const pwStrength   = pwRules.filter((r) => r.ok).length; // 0–5
  const pwAllPass    = pwStrength === PASSWORD_RULES.length;

  const strengthLabel = ["", "Weak", "Weak", "Fair", "Good", "Strong"][pwStrength];
  const strengthColor = pwStrength < 3 ? "bg-red-400" : "bg-primary";

  // Lets the reset page link straight to the "forgot" form
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "forgot") setMode("forgot");
  }, []);

  function switchMode(m: Mode) {
    setMode(m);
    setError(null);
    setInfo(null);
    if (m !== "forgot") setEmail("");
    setPassword("");
    setConfirmPassword("");
    setTouched({ email: false, password: false, confirmPassword: false });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === "signup") {
      if (!emailValid)      { setError("Please enter a valid email address."); return; }
      if (!pwAllPass)       { setError("Your password doesn't meet all the requirements."); return; }
      if (!passwordsMatch)  { setError("Passwords don't match."); return; }
    }

    setLoading(true);
    const supabase = getSupabase();

    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setLoading(false);
      if (error) { setError(error.message); return; }
      // Same message either way, so this can't be used to find out who has an account
      setInfo("If that email has an account, a reset link is on its way. Check spam too.");
      return;
    }

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) { setError(error.message); setLoading(false); return; }
      if (!data.session) {
        setLoading(false);
        setInfo("Check your email and click the confirmation link, then sign in.");
        return;
      }
      router.push("/");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setError(error.message); setLoading(false); return; }
    router.push("/");
  }

  return (
    <main className="min-h-screen flex flex-col">
      <div className="px-6 h-14 flex items-center justify-between w-full max-w-6xl mx-auto">
        <Link href="/" className="inline-flex"><Logo /></Link>
        <ThemeToggle className="-mr-2" />
      </div>

      <div className="flex-1 w-full max-w-6xl mx-auto px-6 pt-8 pb-16 grid lg:grid-cols-2 gap-16 items-center">
        <div className={cn(sky, "hidden lg:block rounded-3xl p-8 pt-12")}>
          <p className="text-[2.5rem] font-medium tracking-[-0.04em] leading-[1.1] text-balance text-center text-[#0a1424] dark:text-white">
            Walk in knowing exactly what to say
          </p>
          <div className="dark mt-9 rounded-2xl overflow-hidden bg-background p-2 shadow-2xl shadow-black/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/interviewer/poster.jpg" alt="Ash, an animated AI interviewer" className="w-full h-72 rounded-xl object-cover object-[50%_10%]" />
            <VoiceLine active className="h-16" />
          </div>
        </div>

        <div className="w-full max-w-sm mx-auto self-start lg:self-center">
          <div className="mb-8">
            <h1 className="text-4xl font-medium tracking-[-0.04em] mb-2">
              {mode === "login" ? "Welcome back" : mode === "signup" ? "Start for free" : "Forgot your password?"}
            </h1>
            <p className="text-zinc-500">
              {mode === "login"
                ? "Sign in to keep practicing."
                : mode === "signup" ? "No card needed." : "We'll email you a link to choose a new one."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Email */}
            <div>
              <label htmlFor="email" className={fieldLabel}>Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className={cn(
                  inputClass,
                  touched.email && !emailValid ? "border-red-300" : "border-zinc-200"
                )}
              />
              {touched.email && !emailValid && (
                <p className="text-sm text-destructive mt-2">Enter a valid email address.</p>
              )}
            </div>

            {/* Password */}
            {mode !== "forgot" && <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="password" className={fieldLabel}>Password</label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-sm text-zinc-500 hover:text-foreground hover:underline underline-offset-4"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <PasswordInput
                key={mode}
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                placeholder="••••••••"
                required
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className={cn(
                  inputClass,
                  touched.password && mode === "signup" && !pwAllPass
                    ? "border-amber-300"
                    : "border-zinc-200"
                )}
              />

              {/* Strength bar + rules — signup only */}
              {mode === "signup" && password.length > 0 && (
                <div className="pt-3 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1 flex-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className={cn(
                            "h-1 flex-1 rounded-full transition-colors",
                            pwStrength >= i ? strengthColor : "bg-zinc-100"
                          )}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-zinc-500 w-10 text-right">{strengthLabel}</span>
                  </div>
                  <ul className="space-y-1">
                    {pwRules.map((r) => (
                      <li key={r.label} className="flex items-center gap-2">
                        {r.ok
                          ? <Check className="w-3 h-3 text-primary flex-shrink-0" />
                          : <X    className="w-3 h-3 text-zinc-300 flex-shrink-0" />
                        }
                        <span className={cn("text-sm", r.ok ? "text-foreground" : "text-zinc-500")}>
                          {r.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>}

            {/* Confirm password — signup only */}
            {mode === "signup" && (
              <div>
                <label htmlFor="confirm" className={fieldLabel}>Confirm password</label>
                <PasswordInput
                  id="confirm"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, confirmPassword: true }))}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                  className={cn(
                    inputClass,
                    touched.confirmPassword && !passwordsMatch ? "border-red-300" : "border-zinc-200"
                  )}
                />
                {touched.confirmPassword && !passwordsMatch && (
                  <p className="text-sm text-destructive mt-2">Passwords don't match.</p>
                )}
                {touched.confirmPassword && passwordsMatch && confirmPassword && (
                  <p className="text-sm text-primary mt-2 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Passwords match.
                  </p>
                )}
              </div>
            )}

            {info && <p role="status" className="border-t border-primary pt-4">{info}</p>}
            {error && <p role="alert" className="text-destructive">{error}</p>}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "One moment" : mode === "login" ? "Sign in" : mode === "signup" ? "Create account" : "Send link"}
            </Button>
          </form>

          <p className="text-zinc-500 mt-8">
            {mode === "login" ? "New here?" : mode === "signup" ? "Already have an account?" : "Remembered it?"}{" "}
            <button
              onClick={() => switchMode(mode === "login" ? "signup" : "login")}
              className="text-primary hover:underline underline-offset-4"
            >
              {mode === "login" ? "Create a free account" : "Sign in"}
            </button>
          </p>

          {mode === "signup" && (
            <p className="text-sm text-zinc-500 mt-4">
              By signing up you agree to our{" "}
              <Link href="/terms" className="underline underline-offset-4 hover:text-foreground transition-colors">Terms</Link>
              {" "}and{" "}
              <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground transition-colors">Privacy Policy</Link>.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
