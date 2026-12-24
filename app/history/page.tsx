"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { MiniMeter } from "@/app/components/score-meter";
import { Button, buttonVariants } from "@/components/ui/button";
import { pageTitle } from "@/lib/styles";
import CompanyLogo from "@/app/components/company-logo";

type SessionRow = {
  id: string;
  role: string;
  status: string;
  started_at: string;
  custom_company_name: string | null;
  question_count: number;
  companies: { name: string } | Array<{ name: string }>;
  feedback: Array<{ score: number | null }>;
};

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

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
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.replace("/login"); return; }
      supabase
        .from("sessions")
        .select("id, role, status, started_at, custom_company_name, question_count, companies(name), feedback(score)")
        .order("started_at", { ascending: false })
        .then(({ data }) => {
          setSessions((data as SessionRow[]) ?? []);
          setLoading(false);
        });
    });
  }, [router]);

  async function handleDelete(sessionId: string) {
    setDeleting(sessionId);
    const supabase = getSupabase();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await fetch("/api/sessions/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, accessToken: session.access_token }),
    });
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setConfirmDelete(null);
    setDeleting(null);
  }

  return (
    <main className="w-full max-w-5xl mx-auto px-6 py-14 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
        <div>
          <h1 className={pageTitle}>Your interviews</h1>
          {!loading && sessions.length > 0 && (
            <p className="text-zinc-500 mt-3">{sessions.length} so far</p>
          )}
        </div>
        <Link href="/start" className={buttonVariants({ size: "lg", className: "flex-shrink-0 self-start" })}>
          New interview
        </Link>
      </div>

      {loading && (
        <div aria-busy="true" className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-16 rounded-lg bg-zinc-50 animate-pulse" />)}
        </div>
      )}

      {!loading && sessions.length === 0 && (
        <div className="border-y border-zinc-100 py-16 text-center">
          <p className="mb-1">Nothing here yet</p>
          <p className="text-zinc-500">Your interviews and scores show up here after your first one.</p>
        </div>
      )}

      {!loading && sessions.length > 0 && (
        <ul className="border-b border-zinc-100">
          {sessions.map((s) => {
            const name = companyName(s);

            if (confirmDelete === s.id) {
              return (
                <li key={s.id} className="border-t border-zinc-100 flex items-center gap-3 min-h-[76px] py-3 flex-wrap">
                  <p className="flex-1 min-w-[180px]">Delete this {name} interview? This can&apos;t be undone, and it won&apos;t give you an extra interview.</p>
                  <Button variant="destructive" onClick={() => handleDelete(s.id)} disabled={deleting === s.id}>
                    {deleting === s.id ? "Deleting" : "Delete"}
                  </Button>
                  <Button variant="outline" onClick={() => setConfirmDelete(null)} autoFocus>Keep it</Button>
                </li>
              );
            }

            return (
              <li key={s.id} className="border-t border-zinc-100 flex items-center gap-1 sm:gap-3">
                <Link
                  href={s.status === "completed" ? `/review/${s.id}` : `/session/${s.id}`}
                  className="flex items-center gap-4 flex-1 min-w-0 py-4 -ml-3 px-3 rounded-lg hover:bg-zinc-50 transition-colors"
                >
                  <CompanyLogo name={name} size="md" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium truncate">
                      {name}
                      {s.status === "in_progress" && <span className="font-normal text-sm text-primary ml-2">In progress</span>}
                    </span>
                    <span className="block text-sm text-zinc-500 truncate">
                      {s.role}, {formatDate(s.started_at)}
                      {s.question_count > 0 && `, ${s.question_count} question${s.question_count !== 1 ? "s" : ""}`}
                    </span>
                  </span>
                  <MiniMeter score={avgScore(s.feedback)} />
                </Link>
                <button
                  onClick={() => setConfirmDelete(s.id)}
                  aria-label={`Delete ${name} interview`}
                  className="p-2.5 rounded-full text-zinc-400 hover:text-destructive transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
