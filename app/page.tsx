import Link from "next/link";
import { Check, X } from "lucide-react";
import VoiceLine from "@/app/components/voice-line";

// ── Data ──────────────────────────────────────────────────────────────────

const companies = [
  "Amazon", "Google", "Meta", "Microsoft", "Apple", "Netflix", "Uber", "Airbnb",
  "Stripe", "Salesforce", "Adobe", "Goldman Sachs", "JPMorgan", "McKinsey",
  "Deloitte", "IBM", "Oracle", "Spotify", "Twitter", "LinkedIn",
];

const steps = [
  {
    title: "Pick your company and role",
    desc: "Choose from 20 top companies. Questions follow each one's real style, like Leadership Principles for Amazon or Googleyness for Google.",
  },
  {
    title: "Answer out loud",
    desc: "Get a behavioral or technical question. Speak your answer and watch it turn into text, or type it if you prefer.",
  },
  {
    title: "Handle the follow-ups",
    desc: "When an answer is vague or missing specifics, the AI probes deeper, up to 2 rounds, just like a real interviewer.",
  },
  {
    title: "See your score and gaps",
    desc: "Every answer gets a score out of 10, what was strong, and exactly what to say next time.",
  },
];

const comparison = [
  { point: "Questions matched to your company and role", us: true, sites: false, human: true },
  { point: "Follow-ups that test your answer", us: true, sites: false, human: true },
  { point: "Ready at 11pm the night before", us: true, sites: true, human: false },
];

const countdownKit: { title: string; desc: string }[] = [
  { title: "LinkedIn rewrite",            desc: "Headline + About section optimised for your target role and company." },
  { title: '"Tell me about yourself"',    desc: "A polished, company-calibrated opening pitch you can deliver cold." },
  { title: "Questions to ask",            desc: "Smart, role-specific questions that make you sound prepared." },
  { title: "3 STAR stories",              desc: "Structured behavioral answers built from your own experience, impact-first." },
  { title: "Thank-you email",             desc: "Send within 24h. Keeps you top of mind without sounding desperate." },
  { title: "Salary negotiation",          desc: "Specific talking points and counter-offer language for your level and company." },
  { title: "Day-of checklist",            desc: "Everything from tech setup to mindset. Nothing forgotten on the day." },
];

const testimonials = [
  {
    quote: "I'd been grinding LeetCode for weeks. This was the first time I actually practised answering Amazon's questions the way they ask them. Got the offer.",
    name: "Priya S.",
    role: "SWE Intern — Amazon",
  },
  {
    quote: "The follow-up questions were brutal in the best way. My real interviewer asked almost the exact same one. I knew exactly what to say.",
    name: "Marcus T.",
    role: "APM candidate — Google",
  },
  {
    quote: "The Countdown Kit alone was worth it. My LinkedIn rewrite got three recruiter messages within a week. That's never happened before.",
    name: "Jamie L.",
    role: "New Grad SWE — Meta",
  },
];

const faqs = [
  {
    q: "Is the $17 a subscription?",
    a: "No. It's a single one-time payment. You get 5 sessions and all 7 Countdown Kit documents, valid for 30 days. No auto-renewal, no hidden charges.",
  },
  {
    q: "What's the difference between Free and the Interview Pack?",
    a: "Free gives you 2 mock interview sessions per calendar month with basic scored feedback. The Interview Pack ($17 one-time) gives you 5 sessions in 30 days, full strengths + gaps feedback, adaptive follow-ups, session history, and all 7 Countdown Kit documents.",
  },
  {
    q: "What exactly is in the Countdown Kit?",
    a: "Seven AI-generated documents: a LinkedIn headline/About rewrite, a 'Tell me about yourself' script, custom questions to ask the interviewer, 3 STAR stories, a thank-you email template, salary negotiation talking points, and a day-of logistics checklist.",
  },
  {
    q: "How are the questions calibrated to each company?",
    a: "Each company has a detailed interview style profile — Amazon's Leadership Principles, Google's Googleyness criteria, Meta's execution values, and more. The AI uses this to generate questions and evaluate your answers against the bar that company actually applies.",
  },
  {
    q: "Do I need to download anything?",
    a: "No. InterviewAI runs entirely in your browser. Open a tab, start your session, done.",
  },
];

const primaryLink =
  "inline-flex items-center justify-center h-12 px-7 rounded-full bg-primary text-primary-foreground text-[15px] font-medium hover:opacity-85 transition-opacity";
const quietLink =
  "inline-flex items-center justify-center h-12 px-7 rounded-full border border-zinc-200 text-[15px] font-medium hover:bg-zinc-50 transition-colors";
const heading = "text-3xl sm:text-[2.75rem] font-medium tracking-[-0.03em] leading-[1.1]";

function Mark({ yes }: { yes: boolean }) {
  return yes ? (
    <Check className="w-4 h-4 text-primary mx-auto" aria-label="Yes" />
  ) : (
    <X className="w-4 h-4 text-zinc-300 mx-auto" aria-label="No" />
  );
}

// ── Page ──────────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <div className="flex flex-col flex-1">

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className="px-6 pt-20 sm:pt-28 pb-16 sm:pb-20 text-center">
        <h1 className="text-[2.75rem] sm:text-7xl font-medium tracking-[-0.045em] leading-[1.02] max-w-3xl mx-auto">
          The unfair interview advantage.
        </h1>
        <VoiceLine active className="my-10 sm:my-12 h-24 sm:h-32 gap-[3px] sm:gap-1.5" />
        <p className="text-zinc-500 text-lg max-w-lg mx-auto leading-relaxed mb-9">
          Answer real questions out loud. Get follow-ups like a real interviewer would ask, then honest feedback, so you walk in knowing what to say.
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <Link href="/pricing" className={primaryLink}>Get the Interview Pack for $17</Link>
          <Link href="/login" className={quietLink}>Try free first</Link>
        </div>
        <p className="text-sm text-zinc-400 mt-6">One payment, no subscription. Free includes 2 interviews a month.</p>
      </section>

      {/* ── Companies ────────────────────────────────────────────────── */}
      <div className="border-y border-zinc-100 py-5 overflow-hidden">
        <div className="flex items-center gap-10 w-max animate-marquee">
          {[...companies, ...companies].map((c, i) => (
            <span key={i} aria-hidden={i >= companies.length} className="text-sm text-zinc-400 whitespace-nowrap">
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* ── A real exchange ──────────────────────────────────────────── */}
      <section className="px-6 py-24 sm:py-32">
        <div className="max-w-5xl mx-auto grid lg:grid-cols-[1.4fr_1fr] gap-14 lg:gap-20">
          <div>
            <p className="text-sm text-primary mb-4">Amazon, SWE Intern</p>
            <h2 className={heading}>
              Tell me about a time you had to deliver a project under a tight deadline.
            </h2>
            <div className="mt-10 space-y-8 max-w-xl">
              <p className="text-zinc-500 leading-relaxed">
                &ldquo;In my last internship, I had three days to ship a feature before the release. I drew up a quick MoSCoW list, cut two edge cases, and shipped the core on time…&rdquo;
              </p>
              <div className="border-t border-zinc-200 pt-6">
                <p className="text-sm text-primary mb-2">Follow-up</p>
                <p className="text-lg leading-snug">
                  What was the measurable outcome of shipping on time, and what would have happened if you&apos;d missed it?
                </p>
              </div>
            </div>
          </div>
          <div className="lg:border-l border-zinc-100 lg:pl-14 self-end">
            <p className="text-8xl font-medium tracking-[-0.05em] leading-none tabular-nums">
              8<span className="text-2xl tracking-normal text-zinc-400"> / 10</span>
            </p>
            <p className="font-medium mt-8 mb-1">Strong</p>
            <p className="text-zinc-500 leading-relaxed">Clear ownership, structured prioritization, shipped on time.</p>
            <p className="font-medium mt-6 mb-1">Improve</p>
            <p className="text-zinc-500 leading-relaxed">Quantify the impact. What was the business outcome?</p>
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className="px-6 py-24 border-t border-zinc-100">
        <div className="max-w-5xl mx-auto">
          <h2 className={`${heading} mb-14`}>Four steps. Real prep.</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
            {steps.map((s, i) => (
              <li key={s.title} className="border-t border-primary pt-5">
                <p className="font-medium mb-2">{i + 1}. {s.title}</p>
                <p className="text-sm text-zinc-500 leading-relaxed">{s.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Comparison ───────────────────────────────────────────────── */}
      <section className="px-6 py-24 border-t border-zinc-100">
        <div className="max-w-4xl mx-auto">
          <h2 className={`${heading} mb-12 max-w-xl`}>Everything else leaves you guessing.</h2>
          <table className="w-full text-sm sm:text-base">
            <thead>
              <tr className="text-xs sm:text-sm text-zinc-500 align-bottom">
                <td className="pb-4" />
                <th scope="col" className="pb-4 px-1 font-medium text-foreground w-[19%]">InterviewAI</th>
                <th scope="col" className="pb-4 px-1 font-normal w-[19%]">Prep sites</th>
                <th scope="col" className="pb-4 px-1 font-normal w-[19%]">Human mock</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((r) => (
                <tr key={r.point} className="border-t border-zinc-100">
                  <th scope="row" className="py-4 pr-3 text-left font-normal">{r.point}</th>
                  <td><Mark yes={r.us} /></td>
                  <td><Mark yes={r.sites} /></td>
                  <td><Mark yes={r.human} /></td>
                </tr>
              ))}
              <tr className="border-t border-zinc-100 text-center text-xs sm:text-sm">
                <th scope="row" className="py-4 pr-3 text-left font-normal text-sm sm:text-base">Price</th>
                <td className="font-medium text-primary">$17 for 5</td>
                <td className="text-zinc-500">Varies</td>
                <td className="text-zinc-500">$100–$200 each</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Countdown Kit ────────────────────────────────────────────── */}
      <section className="px-6 py-24 border-t border-zinc-100">
        <div className="max-w-5xl mx-auto grid lg:grid-cols-[1fr_1.5fr] gap-12 lg:gap-20">
          <div>
            <h2 className={heading}>The Interview Countdown Kit</h2>
            <p className="text-zinc-500 leading-relaxed mt-5 mb-8">
              Seven documents tailored to your company and role, ready before you walk in. Included in the Interview Pack.
            </p>
            <Link href="/pricing" className={quietLink}>Get all 7 for $17</Link>
          </div>
          <dl>
            {countdownKit.map(({ title, desc }) => (
              <div key={title} className="grid sm:grid-cols-[200px_1fr] gap-x-6 gap-y-1 py-4 border-b border-zinc-100 first:border-t">
                <dt className="font-medium">{title}</dt>
                <dd className="text-sm text-zinc-500 leading-relaxed">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Testimonials ─────────────────────────────────────────────── */}
      <section className="px-6 py-24 border-t border-zinc-100">
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-10">
          {testimonials.map((t) => (
            <figure key={t.name} className="flex flex-col gap-5">
              <blockquote className="leading-relaxed flex-1">&ldquo;{t.quote}&rdquo;</blockquote>
              <figcaption className="text-sm">
                {t.name}
                <span className="block text-zinc-500">{t.role}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────────────────── */}
      <section className="px-6 py-24 border-t border-zinc-100">
        <div className="max-w-5xl mx-auto">
          <h2 className={heading}>Start free. Go all-in for $17.</h2>
          <p className="text-zinc-500 mt-4 mb-14">One payment, 30 days, everything you need. No auto-renewal.</p>
          <div className="grid md:grid-cols-[1fr_1.4fr_1fr] gap-10 md:gap-0">
            <Plan name="Free" price="$0" note="No card needed" items={["2 interviews a month", "All 20 companies", "A score for every answer"]}>
              <Link href="/login" className={quietLink}>Start free</Link>
            </Plan>
            <Plan name="Interview Pack" price="$17" note="One-time payment, lasts 30 days" items={["5 interviews", "Full feedback and follow-ups", "All 7 Countdown Kit documents"]} featured>
              <Link href="/pricing" className={primaryLink}>Get the Interview Pack</Link>
            </Plan>
            <Plan name="Unlimited, coming soon" price="$19" note="Per month" items={["Unlimited interviews", "Everything in the Pack"]}>
              <Link href="/pricing" className={quietLink}>Join the waitlist</Link>
            </Plan>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────── */}
      <section className="px-6 py-24 border-t border-zinc-100">
        <div className="max-w-5xl mx-auto grid lg:grid-cols-[1fr_1.5fr] gap-10 lg:gap-20">
          <h2 className={heading}>Everything you need to know.</h2>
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

      {/* ── Final CTA ────────────────────────────────────────────────── */}
      <section className="px-6 py-28 sm:py-36 border-t border-zinc-100 text-center">
        <h2 className="text-4xl sm:text-6xl font-medium tracking-[-0.04em] leading-[1.05] max-w-2xl mx-auto">
          The offer is yours to take.
        </h2>
        <p className="text-zinc-500 text-lg mt-5 mb-9 max-w-md mx-auto leading-relaxed">
          Pick your company, answer a question and see where you stand.
        </p>
        <Link href="/login" className={primaryLink}>Try your first interview free</Link>
      </section>

    </div>
  );
}

function Plan({ name, price, note, items, featured, children }: {
  name: string;
  price: string;
  note: string;
  items: string[];
  featured?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={featured ? "rounded-3xl bg-zinc-50 border border-primary p-8 flex flex-col" : "md:p-8 flex flex-col"}>
      <p className={featured ? "text-primary" : "text-zinc-500"}>{name}</p>
      <p className="text-5xl font-medium tracking-[-0.04em] mt-3">{price}</p>
      <p className="text-sm text-zinc-500 mt-2 mb-7">{note}</p>
      <ul className="space-y-3 text-[15px] flex-1 mb-8">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <Check className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            {item}
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
