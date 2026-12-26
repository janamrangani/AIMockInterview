"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { forgetSession } from "@/lib/supabase-browser";
import Link from "next/link";
import CompanyLogo from "@/app/components/company-logo";
import { MiniMeter } from "@/app/components/score-meter";
import { buttonVariants } from "@/components/ui/button";
import { listCard, pageTitle, panel, sectionTitle } from "@/lib/styles";
import LoadError from "@/app/components/load-error";
import Progress from "@/app/components/progress";
import type { ProgressData } from "@/lib/progress";

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

type SessionRow = {
  id: string;
  role: string;
  status: string;
  started_at: string;
  custom_company_name: string | null;
  companies: { name: string } | Array<{ name: string }>;
  feedback: Array<{ score: number | null }>;
};

type DashboardData = {
  email: string;
  plan: string;
  pack_expires_at: string | null;
  stats: { totalSessions: number; avgScore: number | null; bestScore: number | null };
  progress: ProgressData;
  recentSessions: SessionRow[];
};

function companyName(s: SessionRow): string {
  if (s.custom_company_name) return s.custom_company_name;
  const co = s.companies;
  return (Array.isArray(co) ? co[0]?.name : co?.name) ?? "—";
}

function avgScore(feedback: SessionRow["feedback"]): number | null {
  const scores = feedback.map((f) => f.score).filter((s): s is number => s !== null);
  if (!scores.length) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace("/login"); return; }
      const res = await fetch("/api/dashboard", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.status === 401) { await forgetSession(); router.replace("/login"); return; }
      if (!res.ok) { setFailed(true); return; }
      setData(await res.json());
      setLoading(false);
    });
  }, [router]);

  const firstName = data?.email?.split("@")[0] ?? "";
  const planLabel = data?.plan === "admin" ? "Admin" : data?.plan === "pack" ? "Pack" : "Free plan";

  if (failed) return <LoadError />;

  if (loading || !data) {
    return (
      <main className="w-full max-w-5xl mx-auto px-6 py-16" aria-busy="true">
        <div className="h-12 w-72 max-w-full bg-zinc-100 rounded-lg animate-pulse mb-16" />
        <div className="h-24 bg-zinc-50 rounded-lg animate-pulse mb-16" />
        <div className="h-48 bg-zinc-50 rounded-lg animate-pulse" />
      </main>
    );
  }

  const { stats, recentSessions } = data;

  return (
    <main className="w-full max-w-5xl mx-auto px-6 py-14 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
        <div className="min-w-0">
          <h1 className={`${pageTitle} break-words`}>Welcome back, {firstName}.</h1>
          <p className="text-zinc-500 mt-3">
            {planLabel}
            {data.plan === "pack" && data.pack_expires_at &&
              `, valid until ${new Date(data.pack_expires_at).toLocaleDateString("en-US", { month: "long", day: "numeric" })}`}
          </p>
        </div>
        <Link href="/start" className={buttonVariants({ size: "lg", className: "flex-shrink-0 self-start" })}>
          New interview
        </Link>
      </div>

      <dl className={`${panel} grid grid-cols-3 divide-x divide-zinc-100 mb-14`}>
        {[
          { label: "Interviews", value: stats.totalSessions, outOf: false },
          { label: "Average score", value: stats.avgScore, outOf: true },
          { label: "Best score", value: stats.bestScore, outOf: true },
        ].map((s) => (
          <div key={s.label} className="py-7 px-4 sm:p-9 flex flex-col-reverse justify-end">
            <dt className="text-xs sm:text-sm text-zinc-500 mt-2">{s.label}</dt>
            <dd className="text-4xl sm:text-6xl font-medium tracking-[-0.05em] tabular-nums leading-none">
              {s.value ?? <span className="text-zinc-300">–</span>}
              {s.outOf && s.value != null && <span className="text-sm sm:text-lg tracking-normal text-zinc-400"> / 10</span>}
            </dd>
          </div>
        ))}
      </dl>

      {data.plan === "free" && (
        <p className="mb-14 text-zinc-500">
          You&apos;re on the free plan.{" "}
          <Link href="/pricing" className="text-primary underline underline-offset-4">
            Unlock full feedback, follow-ups and the Countdown Kit for $17
          </Link>
        </p>
      )}

      <Progress data={data.progress} />

      <section>
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className={sectionTitle}>Recent interviews</h2>
          {recentSessions.length > 0 && (
            <Link href="/history" className="text-sm text-zinc-500 hover:text-foreground transition-colors">View all</Link>
          )}
        </div>

        {recentSessions.length === 0 ? (
          <div className={`${panel} py-14 px-6 text-center`}>
            <p className="mb-1">Nothing here yet</p>
            <p className="text-zinc-500">Your interviews and scores show up here after your first one.</p>
          </div>
        ) : (
          <ul className={listCard}>
            {recentSessions.map((s) => {
              const name = companyName(s);
              return (
                <li key={s.id}>
                  <Link
                    href={s.status === "completed" ? `/review/${s.id}` : `/session/${s.id}`}
                    className="flex items-center gap-4 py-4 px-4 sm:px-6 hover:bg-zinc-50 transition-colors"
                  >
                    <CompanyLogo name={name} size="md" />
                    <span className="flex-1 min-w-0">
                      <span className="block font-medium truncate">{name}</span>
                      <span className="block text-sm text-zinc-500 truncate">{s.role}, {formatDate(s.started_at)}</span>
                    </span>
                    <MiniMeter score={avgScore(s.feedback)} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <nav aria-label="More" className="grid sm:grid-cols-2 gap-4 sm:gap-6 mt-14">
        {[
          { href: "/kit", label: "Countdown Kit", desc: "Seven documents for the days before your interview" },
          { href: "/profile", label: "Profile and resume", desc: "Add your resume to get questions about your own experience" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className={`${panel} group p-7 hover:border-primary transition-colors`}>
            <span className="block text-lg font-medium group-hover:text-primary transition-colors">{l.label}</span>
            <span className="block text-zinc-500 mt-1">{l.desc}</span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
