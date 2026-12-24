"use client";
// app/start/page.tsx
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fieldLabel, pageTitle } from "@/lib/styles";

type Company = { id: string; name: string };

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
    });
  }, [router]);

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
      }),
    });

    const json = await res.json();

    if (!res.ok) {
      if (json.error === "free_cap_reached" || json.error === "pack_cap_reached" || json.error === "pack_expired") {
        setCapReached(true);
        setError(json.message);
      } else {
        setError(json.message ?? json.error ?? "Something went wrong.");
      }
      setSubmitting(false);
      return;
    }

    router.push(`/session/${json.session.id}`);
  }

  const canSubmit = companyId && role.trim() && !submitting && (!isOther || customCompanyName.trim());

  return (
    <main className="w-full max-w-lg mx-auto px-6 py-14 sm:py-20">
      <h1 className={`${pageTitle} text-center mb-12`}>Who are you interviewing with?</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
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
