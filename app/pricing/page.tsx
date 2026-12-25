"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { Check } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { field, pageTitle } from "@/lib/styles";
import { cn } from "@/lib/utils";

const kitDocs: { title: string; desc: string }[] = [
  { title: "LinkedIn rewrite",            desc: "Headline + About section optimised for your target role." },
  { title: '"Tell me about yourself"',    desc: "A polished, company-calibrated opening pitch." },
  { title: "Questions to ask",            desc: "Smart, role-specific questions that signal preparation." },
  { title: "3 STAR stories",              desc: "Structured behavioral answers with real impact framing." },
  { title: "Thank-you email",             desc: "Send within 24h. Keeps you top of mind." },
  { title: "Salary negotiation",          desc: "Specific talking points and counter-offer language." },
  { title: "Day-of checklist",            desc: "Everything from tech setup to mindset, so nothing is forgotten." },
];

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

function CheckoutButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setLoading(true);
    setError(null);
    const supabase = getSupabase();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { window.location.href = "/login"; return; }
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken: session.access_token }),
    });
    const json = await res.json();
    if (!res.ok || !json.url) { setError(json.error ?? "Couldn't start checkout. Try again."); setLoading(false); return; }
    window.location.href = json.url;
  }

  return (
    <div>
      <Button onClick={handleCheckout} disabled={loading} size="lg">
        {loading ? "Opening checkout" : "Get the Interview Pack"}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive mt-3">{error}</p>}
    </div>
  );
}

function NotifyMeForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setState(res.ok ? "done" : "error");
  }

  if (state === "done") return <p role="status" className="text-primary">You&apos;re on the list.</p>;

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        aria-label="Email for the waitlist"
        placeholder="you@example.com"
        className={cn(field, "rounded-full")}
      />
      <Button type="submit" variant="outline" size="lg" className="w-full" disabled={state === "loading"}>
        {state === "loading" ? "Saving" : "Join the waitlist"}
      </Button>
      {state === "error" && <p role="alert" className="text-sm text-destructive">That didn&apos;t save. Try again.</p>}
    </form>
  );
}

const freeFeatures = [
  "2 interviews a month, up to 10 questions each",
  "Behavioral and technical questions",
  "19 companies, or add your own",
  "A score for every answer",
];

const packFeatures = [
  "5 interviews, up to 10 questions each",
  "Behavioral and technical questions",
  "19 companies, or add your own",
  "What was strong and what to improve, for every answer",
  "Up to 2 follow-ups per question",
  "Questions based on your resume",
  "All 7 Countdown Kit documents",
];

const unlimitedFeatures = ["Unlimited interviews", "Everything in the Interview Pack", "Priority support"];

const faqs = [
  { q: "When does my Interview Pack expire?", a: "30 days from the date of purchase. Within that window you get 5 mock interview sessions of up to 10 questions each, and unlimited access to all Countdown Kit documents." },
  { q: "What's the Countdown Kit?", a: "Seven AI-generated job-search documents personalised to your target company and role: a LinkedIn headline/About rewrite, a 'Tell me about yourself' script, custom questions to ask the interviewer, 3 STAR stories, a thank-you email, salary negotiation talking points, and a day-of logistics checklist." },
  { q: "Is the $17 a subscription?", a: "No. It's a single one-time payment. No auto-renewal, no hidden charges." },
  { q: "What's the Free plan?", a: "Two mock interview sessions per calendar month, with up to 10 questions each, across all companies, with scored feedback. No credit card required." },
  { q: "Which companies are supported?", a: "19 companies, including Amazon, Google, Meta, Microsoft, Apple, Netflix, Stripe and OpenAI, with questions and feedback calibrated to each one's interview style. If yours isn't listed, choose Other and type its name." },
  { q: "When is the Unlimited plan launching?", a: "We're working on it. Join the waitlist and we'll email you the moment it goes live." },
];

function Plan({ name, price, unit, items, featured, children }: {
  name: string;
  price: string;
  unit: string;
  items: string[];
  featured?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={featured ? "rounded-3xl bg-zinc-50 border border-primary p-8 flex flex-col" : "md:p-8 flex flex-col"}>
      <h2 className={featured ? "text-primary" : "text-zinc-500"}>{name}</h2>
      <p className="text-6xl font-medium tracking-[-0.05em] mt-3">{price}</p>
      <p className="text-sm text-zinc-500 mt-2 mb-7">{unit}</p>
      <ul className="space-y-3 text-[15px] flex-1 mb-8">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <Check className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            {item}
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}

export default function PricingPage() {
  return (
    <main className="flex flex-col flex-1">
      <header className="px-6 pt-16 sm:pt-24 pb-14 text-center">
        <h1 className={cn(pageTitle, "sm:text-7xl")}>Walk in ready. For $17.</h1>
        <p className="text-zinc-500 text-lg mt-5">Start free, or pay once. It never renews.</p>
      </header>

      <div className="px-6 pb-24">
        <div className="max-w-5xl mx-auto grid md:grid-cols-[1fr_1.4fr_1fr] gap-12 md:gap-0">
          <Plan name="Free" price="$0" unit="No card needed" items={freeFeatures}>
            <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>Start free</Link>
          </Plan>
          <Plan name="Interview Pack" price="$17" unit="One payment, lasts 30 days" items={packFeatures} featured>
            <CheckoutButton />
          </Plan>
          <Plan name="Unlimited, coming soon" price="$19" unit="Per month" items={unlimitedFeatures}>
            <NotifyMeForm />
          </Plan>
        </div>
        <p className="text-center text-sm text-zinc-500 mt-10">Payments are handled securely by Stripe.</p>
      </div>

      <section className="px-6 py-24 border-t border-zinc-100">
        <div className="max-w-5xl mx-auto grid lg:grid-cols-[1fr_1.5fr] gap-12 lg:gap-20">
          <div>
            <h2 className="text-3xl sm:text-[2.75rem] font-medium tracking-[-0.03em] leading-[1.1]">Inside the Countdown Kit</h2>
            <p className="text-zinc-500 leading-relaxed mt-5">Seven documents, written for your company and role.</p>
          </div>
          <dl>
            {kitDocs.map(({ title, desc }) => (
              <div key={title} className="grid sm:grid-cols-[200px_1fr] gap-x-6 gap-y-1 py-4 border-b border-zinc-100 first:border-t">
                <dt className="font-medium">{title}</dt>
                <dd className="text-sm text-zinc-500 leading-relaxed">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="px-6 py-24 border-t border-zinc-100">
        <div className="max-w-5xl mx-auto grid lg:grid-cols-[1fr_1.5fr] gap-10 lg:gap-20">
          <h2 className="text-3xl sm:text-[2.75rem] font-medium tracking-[-0.03em] leading-[1.1]">Before you buy</h2>
          <div>
            {faqs.map((faq) => (
              <details key={faq.q} className="group border-b border-zinc-100 first:border-t">
                <summary className="flex items-center justify-between py-5 cursor-pointer list-none gap-4">
                  <span className="font-medium">{faq.q}</span>
                  <span aria-hidden="true" className="text-zinc-400 flex-shrink-0 text-xl leading-none transition-transform group-open:rotate-45 select-none">+</span>
                </summary>
                <p className="pb-6 text-zinc-500 leading-relaxed max-w-prose">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
