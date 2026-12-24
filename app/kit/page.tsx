"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { field, fieldLabel, pageTitle } from "@/lib/styles";
import { ChevronDown } from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

type DocType =
  | "linkedin_headline"
  | "tell_me_about_yourself"
  | "interviewer_questions"
  | "star_story"
  | "thank_you_email"
  | "negotiation_points"
  | "logistics_checklist";

type Company = { id: string; name: string };

type DocState = {
  open: boolean;
  input: string;
  output: string | null;
  loading: boolean;
  copied: boolean;
  error: string | null;
};

// ── Kit doc metadata ──────────────────────────────────────────────────────────

const KIT_DOCS: {
  type: DocType;
  title: string;
  desc: string;
  inputLabel: string | null;
  inputPlaceholder: string | null;
  inputHint: string | null;
  optional?: boolean;
}[] = [
  {
    type: "linkedin_headline",
    title: "LinkedIn rewrite",
    desc: "Headline + About section optimised for your target role.",
    inputLabel: "Your current LinkedIn headline & About section",
    inputPlaceholder: "Software Engineer at Acme Corp. Passionate about building products.\n\nAbout: I've been working in software for 5 years...",
    inputHint: "Paste your current headline and About section. The more you give, the better the rewrite.",
  },
  {
    type: "tell_me_about_yourself",
    title: '"Tell me about yourself"',
    desc: "A polished, company-calibrated 60-second opening pitch.",
    inputLabel: "Your background (2–4 sentences)",
    inputPlaceholder: "4 years of backend experience at a fintech startup, led a team of 3, shipped a payment processing system that handles $2M/day...",
    inputHint: "Brief bullet points are fine. Focus on your most relevant experience.",
  },
  {
    type: "interviewer_questions",
    title: "Questions to ask",
    desc: "Smart, role-specific questions that signal preparation.",
    optional: true,
    inputLabel: "Context (optional)",
    inputPlaceholder: "I'm most interested in the team culture and technical challenges. I've heard they're scaling their infra team...",
    inputHint: "Optional: share what you care about most in a role. Leave blank for general questions.",
  },
  {
    type: "star_story",
    title: "STAR story",
    desc: "A rough work story structured into a clean behavioral answer.",
    inputLabel: "Your rough story",
    inputPlaceholder: "Last year I noticed our CI pipeline was taking 40 minutes. I figured out the bottleneck was our test suite running sequentially. I parallelized it and got it down to 8 minutes...",
    inputHint: "Write it rough. Don't worry about structure, just tell what happened.",
  },
  {
    type: "thank_you_email",
    title: "Thank-you email",
    desc: "Send within 24h to stay top of mind.",
    inputLabel: "Interview details",
    inputPlaceholder: "Interviewed with Sarah (engineering manager) and Tom (senior SWE). We talked about their Kafka migration and I mentioned my experience with distributed systems. The role is senior SWE on the infra team.",
    inputHint: "Include interviewer names and any specific topics you discussed.",
  },
  {
    type: "negotiation_points",
    title: "Salary negotiation",
    desc: "Specific talking points and counter-offer language.",
    inputLabel: "Your situation",
    inputPlaceholder: "They offered $160k base + 15% bonus. I currently make $145k. I have 6 YOE. I have a competing offer from Meta for $175k...",
    inputHint: "Include the offer details and any competing offers or leverage you have.",
  },
  {
    type: "logistics_checklist",
    title: "Day-of checklist",
    desc: "Everything from tech setup to mindset, so nothing is forgotten.",
    inputLabel: null,
    inputPlaceholder: null,
    inputHint: null,
  },
];

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// ── One document ──────────────────────────────────────────────────────────────

function DocRow({ doc, state, onToggle, onInputChange, onGenerate, onCopy }: {
  doc: (typeof KIT_DOCS)[number];
  state: DocState;
  onToggle: () => void;
  onInputChange: (v: string) => void;
  onGenerate: () => void;
  onCopy: () => void;
}) {
  const { type, title, desc, inputLabel, inputPlaceholder, inputHint, optional } = doc;

  return (
    <div className="border-t border-zinc-100">
      <button
        onClick={onToggle}
        aria-expanded={state.open}
        className="group w-full flex items-center gap-6 py-5 text-left"
      >
        <span className="flex-1 min-w-0">
          <span className="block text-lg font-medium group-hover:text-primary transition-colors">{title}</span>
          <span className="block text-zinc-500 mt-0.5">{desc}</span>
        </span>
        {state.output && !state.open && <span className="text-sm text-primary flex-shrink-0">Ready</span>}
        <ChevronDown className={cn("w-4 h-4 text-zinc-400 flex-shrink-0 transition-transform", state.open && "rotate-180")} />
      </button>

      {state.open && (
        <div className="pb-10 pt-2 space-y-5">
          {inputLabel && (
            <div>
              <label htmlFor={type} className={fieldLabel}>{inputLabel}</label>
              <textarea
                id={type}
                value={state.input}
                onChange={(e) => onInputChange(e.target.value)}
                placeholder={inputPlaceholder ?? ""}
                rows={5}
                className={cn(field, "h-auto py-3 leading-relaxed resize-y")}
              />
              {inputHint && <p className="text-sm text-zinc-500 mt-2">{inputHint}</p>}
            </div>
          )}

          <Button
            onClick={onGenerate}
            variant={state.output ? "outline" : "default"}
            size="lg"
            disabled={state.loading || (!!inputLabel && !optional && !state.input.trim())}
          >
            {state.loading ? "Writing it now" : state.output ? "Write it again" : "Write it for me"}
          </Button>

          {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}

          {state.output && (
            <div className="border-t border-primary pt-6">
              <p className="leading-relaxed whitespace-pre-wrap break-words max-w-prose">{state.output}</p>
              <Button onClick={onCopy} size="lg" className="mt-6">{state.copied ? "Copied" : "Copy"}</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

function makeDefaultState(): DocState {
  return { open: false, input: "", output: null, loading: false, copied: false, error: null };
}

export default function KitPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [customCompanyName, setCustomCompanyName] = useState("");
  const [role, setRole] = useState("");
  const otherCompany = companies.find((c) => c.name === "Other");
  const isOther = companyId === "other" || companyId === otherCompany?.id;
  const [userId, setUserId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [plan, setPlan] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [docStates, setDocStates] = useState<Record<DocType, DocState>>(
    () => Object.fromEntries(KIT_DOCS.map((d) => [d.type, makeDefaultState()])) as Record<DocType, DocState>
  );
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace("/login"); return; }
      setUserId(session.user.id);
      setAccessToken(session.access_token);

      const [{ data: companiesData }, { data: profileData }] = await Promise.all([
        supabase.from("companies").select("id, name").order("name"),
        supabase.from("profiles").select("plan").eq("id", session.user.id).single(),
      ]);

      setCompanies(companiesData ?? []);
      setPlan(profileData?.plan ?? "free");
      setAuthLoading(false);
    });
  }, [router]);

  const updateDoc = useCallback((type: DocType, patch: Partial<DocState>) => {
    setDocStates((prev) => ({ ...prev, [type]: { ...prev[type], ...patch } }));
  }, []);

  async function handleGenerate(doc: (typeof KIT_DOCS)[number]) {
    const { type } = doc;
    updateDoc(type, { loading: true, error: null });

    try {
      const res = await fetch("/api/generate-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          type,
          companyId,
          role: role.trim(),
          userInput: docStates[type].input,
          accessToken,
          customCompanyName: isOther ? customCompanyName.trim() : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Generation failed.");
      updateDoc(type, { output: json.document.output_text, loading: false });
    } catch (err) {
      updateDoc(type, { loading: false, error: (err as Error).message });
    }
  }

  async function handleCopy(type: DocType) {
    const text = docStates[type].output;
    if (!text) return;
    await navigator.clipboard.writeText(text);
    updateDoc(type, { copied: true });
    setTimeout(() => updateDoc(type, { copied: false }), 2000);
  }

  const isPaidUser = plan === "pack" || plan === "admin";
  const ready = companyId && role.trim() && (!isOther || customCompanyName.trim());

  if (authLoading) {
    return (
      <main className="w-full max-w-3xl mx-auto px-6 py-16" aria-busy="true">
        <div className="h-12 w-80 max-w-full bg-zinc-100 rounded-lg animate-pulse mb-14" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 rounded-lg bg-zinc-50 animate-pulse" />)}
        </div>
      </main>
    );
  }

  return (
    <main className="w-full max-w-3xl mx-auto px-6 py-14 sm:py-16">
      <h1 className={pageTitle}>Seven documents. One interview.</h1>
      <p className="text-zinc-500 text-lg mt-4 mb-12 max-w-lg leading-relaxed">
        The Countdown Kit writes each one for your company and role.
      </p>

      {!isPaidUser && (
        <>
          <div className="rounded-3xl border border-primary bg-zinc-50 p-8 mb-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <p className="max-w-sm leading-relaxed">The Kit comes with the Interview Pack, a single $17 payment.</p>
            <Link href="/pricing" className={buttonVariants({ size: "lg", className: "flex-shrink-0" })}>Get the Pack</Link>
          </div>
          <dl className="border-b border-zinc-100">
            {KIT_DOCS.map((d) => (
              <div key={d.type} className="border-t border-zinc-100 py-5">
                <dt className="text-lg font-medium">{d.title}</dt>
                <dd className="text-zinc-500 mt-0.5">{d.desc}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {isPaidUser && (
        <>
          <div className="grid sm:grid-cols-2 gap-5 mb-10">
            <div>
              <label htmlFor="company" className={fieldLabel}>Company</label>
              <Select id="company" value={companyId} onValueChange={(v) => { setCompanyId(v ?? ""); setCustomCompanyName(""); }}>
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
                placeholder="Senior SWE, Product Manager…"
              />
            </div>
          </div>

          {!ready && <p className="text-primary mb-6">Fill in the company and role to open the documents.</p>}

          {/* A disabled fieldset also keeps keyboard users out until it's ready */}
          <fieldset disabled={!ready} className={cn("border-b border-zinc-100 min-w-0", !ready && "opacity-50")}>
            {KIT_DOCS.map((doc) => (
              <DocRow
                key={doc.type}
                doc={doc}
                state={docStates[doc.type]}
                onToggle={() => updateDoc(doc.type, { open: !docStates[doc.type].open })}
                onInputChange={(v) => updateDoc(doc.type, { input: v })}
                onGenerate={() => handleGenerate(doc)}
                onCopy={() => handleCopy(doc.type)}
              />
            ))}
          </fieldset>
        </>
      )}
    </main>
  );
}
