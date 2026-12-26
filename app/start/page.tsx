"use client";
// app/start/page.tsx
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { fieldLabel, pageTitle, panel } from "@/lib/styles";

type Company = { id: string; name: string };
type LastJob = {
  company_id: string;
  custom_company_name: string | null;
  role: string;
  job_description: string;
  companies: { name: string } | null;
};
type Profile = { paid: boolean; resume_filename: string | null; last_job: LastJob | null };

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export default function StartPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [customCompanyName, setCustomCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [video, setVideo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capReached, setCapReached] = useState(false);

  const otherCompany = companies.find((c) => c.name === "Other");
  const isOther = companyId === "other" || companyId === otherCompany?.id;
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.replace("/login"); return; }
      supabase
        .from("companies")
        .select("id, name")
        .order("name")
        .then(({ data, error: err }) => {
          if (err) setError(`Could not load companies: ${err.message}`);
          else setCompanies(data ?? []);
        });
      // If this fails the box below just stays open: the server checks the plan too.
      fetch("/api/profile", { headers: { Authorization: `Bearer ${session.access_token}` } })
        .then((res) => (res.ok ? res.json() : null))
        .then(setProfile)
        .catch(() => {});
    });
  }, [router]);

  function reuseJob(job: LastJob) {
    setCompanyId(job.company_id);
    setCustomCompanyName(job.custom_company_name ?? "");
    setRole(job.role);
    setJobDescription(job.job_description);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setCapReached(false);

    const supabase = getSupabase();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { router.replace("/login"); return; }

    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyId: isOther ? otherCompany?.id ?? companyId : companyId,
        role: role.trim(),
        accessToken: session.access_token,
        customCompanyName: isOther ? customCompanyName.trim() : undefined,
        jobDescription: jobDescription.trim() || undefined,
      }),
    });

    const json = await res.json();

    if (!res.ok) {
      if (json.error === "free_cap_reached" || json.error === "pack_cap_reached" || json.error === "pack_expired" || json.error === "job_needs_pack") {
        setCapReached(true);
        setError(json.message);
      } else {
        setError(json.message ?? json.error ?? "Something went wrong.");
      }
      setSubmitting(false);
      return;
    }

    router.push(`/session/${json.session.id}${video ? "?video=1" : ""}`);
  }

  const canSubmit = companyId && role.trim() && !submitting && (!isOther || customCompanyName.trim());

  return (
    <main className="w-full max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <h1 className={`${pageTitle} mx-auto text-center mb-10`}>Who are you interviewing with?</h1>

      <form onSubmit={handleSubmit} className={`${panel} p-6 sm:p-9 space-y-6`}>
        {profile?.last_job && !jobDescription && (
          <button
            type="button"
            onClick={() => reuseJob(profile.last_job!)}
            className="group block w-full rounded-xl border border-zinc-200 bg-card p-4 text-left hover:border-primary transition-colors"
          >
            <span className="block font-medium group-hover:text-primary transition-colors">Use the same job as last time</span>
            <span className="block mt-1 text-sm text-zinc-500 break-words">
              {profile.last_job.role}, {profile.last_job.custom_company_name ?? profile.last_job.companies?.name}
            </span>
          </button>
        )}

        <div>
          <label htmlFor="company" className={fieldLabel}>Company</label>
          <Select id="company" value={companyId} onValueChange={(v) => { setCompanyId(v ?? ""); setCustomCompanyName(""); }} required>
            <SelectTrigger>
              <SelectValue placeholder="Select a company" />
            </SelectTrigger>
            <SelectContent>
              {companies.filter((c) => c.name !== "Other").map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
              <SelectItem value={otherCompany?.id ?? "other"}>Other…</SelectItem>
            </SelectContent>
          </Select>
          {isOther && (
            <Input
              value={customCompanyName}
              onChange={(e) => setCustomCompanyName(e.target.value)}
              aria-label="Company name"
              placeholder="Company name, like Palantir"
              className="mt-3"
              autoFocus
            />
          )}
        </div>

        <div>
          <label htmlFor="role" className={fieldLabel}>Role</label>
          <Input
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="SWE Intern, Product Manager…"
            required
          />
        </div>

        <div>
          {profile?.paid === false ? (
            <>
              <p className={fieldLabel}>Job description</p>
              <div className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-card p-4">
                <Lock aria-hidden="true" className="w-4 h-4 mt-1 shrink-0 text-zinc-400" />
                <p className="text-zinc-500">
                  Paste a job post and add your resume to get questions for that exact job.{" "}
                  <Link href="/pricing" className="text-primary underline underline-offset-4">Included in the Interview Pack</Link>
                </p>
              </div>
            </>
          ) : (
            <>
              <label htmlFor="job" className={fieldLabel}>Job description (optional)</label>
              <Textarea
                id="job"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={5}
                placeholder="Paste the job post here. Your questions and feedback will be about this exact job."
                className="rounded-xl border-zinc-200 bg-card px-4 py-3 text-base leading-relaxed placeholder:text-zinc-400"
              />
            </>
          )}
          {profile?.paid && (
            <p className="mt-2.5 text-sm text-zinc-500 break-words">
              {profile.resume_filename ? (
                <>Also using your resume, {profile.resume_filename}. <Link href="/profile" className="text-primary underline underline-offset-4">Change it</Link></>
              ) : (
                <><Link href="/profile" className="text-primary underline underline-offset-4">Add your resume</Link> to get questions about your own experience.</>
              )}
            </p>
          )}
        </div>

        <fieldset>
          <legend className={fieldLabel}>Interview style</legend>
          <div className="grid grid-cols-2 gap-3">
            <StyleChoice title="Voice" desc="Hear each question." checked={!video} onChange={() => setVideo(false)} />
            <StyleChoice title="Video call" desc="Face an AI interviewer." checked={video} onChange={() => setVideo(true)} />
          </div>
        </fieldset>

        {error && (
          <div role="alert" className={capReached ? "border-t border-primary pt-4" : ""}>
            <p className={capReached ? "" : "text-destructive"}>{error}</p>
            {capReached && (
              <Link href="/pricing" className="text-primary underline underline-offset-4 mt-1 inline-block">
                Get the Interview Pack
              </Link>
            )}
          </div>
        )}

        <Button type="submit" disabled={!canSubmit} className="w-full" size="lg">
          {submitting ? "Starting" : "Start interview"}
        </Button>
      </form>
    </main>
  );
}

function StyleChoice({ title, desc, checked, onChange }: { title: string; desc: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="block cursor-pointer rounded-xl border border-zinc-200 bg-card p-4 transition-colors hover:border-zinc-300 has-[:checked]:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary">
      <input type="radio" name="style" checked={checked} onChange={onChange} className="sr-only" />
      <span className={checked ? "block font-medium text-primary" : "block font-medium"}>{title}</span>
      <span className="block mt-1 text-sm text-zinc-500">{desc}</span>
    </label>
  );
}
