import Link from "next/link";
import { Check, X } from "lucide-react";
import CallHero from "@/app/components/call-hero";
import VoiceLine from "@/app/components/voice-line";
import { heading, lead, panel as stillPanel } from "@/lib/styles";

// ── Data ──────────────────────────────────────────────────────────────────

// Keep in step with the companies table in Supabase, which fills the interview menu.
const companies = [
  "Amazon", "Google", "Meta", "Microsoft", "Apple", "Netflix", "Nvidia", "OpenAI",
  "Uber", "Airbnb", "Stripe", "Salesforce", "Adobe", "Goldman Sachs", "JPMorgan",
  "McKinsey", "Spotify", "Twitter/X", "LinkedIn",
];

const comparison = [
  { point: "Asks you the questions out loud", us: true, lists: false, human: true },
  { point: "Face to face on a video call", us: true, lists: false, human: true },
  { point: "Questions from your job description and resume", us: true, lists: false, human: true },
  { point: "Follow-ups that test your answer", us: true, lists: false, human: true },
  { point: "Ready at 11pm the night before", us: true, lists: true, human: false },
];

const questionTypes = [
  { title: "Behavioral", desc: "Stories from your past work.", example: "Tell me about a time a launch went wrong. What did you do?" },
  { title: "Technical", desc: "The skills and tools the job needs, explained out loud.", example: "Your checkout API slows down at peak hours. Where do you look first?" },
  { title: "Coding", desc: "A problem to solve in the code editor.", example: "Given a list of payments, return the first duplicate." },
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

const faqs = [
  {
    q: "Is the $17 a subscription?",
    a: "No. It's a single one-time payment. You get 5 sessions of up to 10 questions each, and all 7 Countdown Kit documents, valid for 30 days. No auto-renewal, no hidden charges.",
  },
  {
    q: "What's the difference between Free and the Interview Pack?",
    a: "Free gives you 2 mock interview sessions per calendar month, up to 10 questions each, with basic scored feedback. The Interview Pack ($17 one-time) gives you 5 sessions in 30 days, questions built from the job description you paste in, full strengths + gaps feedback, adaptive follow-ups, session history, and all 7 Countdown Kit documents.",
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
    q: "Can I practice for one specific job?",
    a: "Yes. With the Interview Pack, paste the job description when you start. Ash builds the questions, follow-ups and feedback around the skills that job asks for. Add your resume on your Profile page and Ash also asks about your own experience.",
  },
  {
    q: "What kinds of questions are there?",
    a: "Three. Behavioral questions are about your past work. Technical questions test the skills and tools the job needs, and you explain your answer out loud. Coding questions are solved in a code editor. You choose the kind before each question, on every plan.",
  },
  {
    q: "Is Ash a real person?",
    a: "No. Ash is an animated AI interviewer with an AI voice. Your camera is optional, and its picture stays on your own screen: it is never sent to us or saved. If you would rather not have video, choose Voice when you start.",
  },
  {
    q: "Do I need to download anything?",
    a: "No. Hirehearsal runs entirely in your browser. Open a tab, start your session, done.",
  },
];

const primaryLink = "glossy h-12 px-7 rounded-xl text-[15px]";
const quietLink =
  "inline-flex items-center justify-center h-12 px-7 rounded-xl border border-zinc-200 bg-card text-[15px] font-medium hover:bg-zinc-50 transition-colors";
const section = "px-4 sm:px-6 py-16 sm:py-24";
const panel = `rise ${stillPanel}`;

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

      <CallHero />

      {/* ── Companies ────────────────────────────────────────────────── */}
      <div className="py-6 overflow-hidden max-w-6xl w-full mx-auto [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="flex items-center gap-12 w-max animate-marquee">
          {[...companies, ...companies].map((c, i) => (
            <span key={i} aria-hidden={i >= companies.length} className="font-medium text-zinc-400 whitespace-nowrap">
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className={section}>
        <h2 className={heading}>Real practice, in four steps</h2>
        <div className="max-w-5xl mx-auto mt-12 sm:mt-16 grid md:grid-cols-5 gap-4">
          <Step wide title="Pick your company." desc="Choose from 19, or type in your own. Questions follow each one's real style.">
            <div className="flex flex-wrap justify-center gap-2 max-w-sm">
              {["Google", "Apple", "Amazon", "Netflix", "Stripe", "OpenAI", "Your company"].map((c) => (
                <span key={c} className={c === "Amazon" ? "glossy h-10 px-4 rounded-xl text-sm" : "inline-flex items-center h-10 px-4 rounded-xl border border-zinc-100 bg-card text-sm shadow-sm"}>{c}</span>
              ))}
            </div>
          </Step>
          <Step title="Answer out loud." desc="On video or voice only. Watch your words turn into text, or type instead.">
            <VoiceLine active className="h-28 gap-[2px] md:gap-px lg:gap-[2px] xl:gap-[3px]" />
          </Step>
          <Step title="Handle the follow-ups." desc="When an answer is vague, Ash digs deeper, up to 2 rounds.">
            <div className="w-full max-w-sm space-y-3 text-[15px] leading-snug">
              <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-zinc-100 px-4 py-3">We shipped it on time.</p>
              <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md border border-zinc-100 bg-card px-4 py-3 shadow-sm">What was the measurable outcome?</p>
            </div>
          </Step>
          <Step wide title="See what to fix." desc="Every answer gets a score out of 10, what was strong, and what to say next time.">
            <div className="w-full max-w-sm rounded-2xl border border-zinc-100 bg-card p-6">
              <p className="text-5xl font-medium tracking-[-0.04em]">8<span className="text-lg tracking-normal text-zinc-400"> / 10</span></p>
              <div aria-hidden="true" className="mt-4 h-2 rounded-full bg-zinc-100"><div className="h-full w-4/5 rounded-full bg-primary" /></div>
            </div>
          </Step>
        </div>
      </section>

      {/* ── Your exact job ───────────────────────────────────────────── */}
      <section className={section}>
        <h2 className={heading}>Practice for the exact job you want</h2>
        <p className={lead}>Paste the job description and add your resume. Ash asks about both, like the real interviewer will.</p>
        <div className={`${panel} max-w-5xl mx-auto mt-12 p-5 sm:p-10 grid md:grid-cols-2 gap-5 sm:gap-8`}>
          <div className="min-w-0 space-y-4 text-[15px] leading-relaxed">
            <div className="rounded-2xl border border-zinc-100 bg-card p-5 shadow-sm">
              <p className="text-sm text-zinc-500 mb-2">Example job description</p>
              <p>Backend Engineer, Payments. You will build <Match>reliable APIs with Node.js</Match> and keep checkout fast during busy hours.</p>
            </div>
            <div className="rounded-2xl border border-zinc-100 bg-card p-5 shadow-sm">
              <p className="text-sm text-zinc-500 mb-2">Example resume</p>
              <p>Built the <Match>order service at a food delivery startup</Match> with Node.js and Postgres.</p>
            </div>
          </div>
          <div className="min-w-0 flex flex-col justify-center rounded-2xl border border-primary/60 bg-card p-6 sm:p-8">
            <p className="text-sm text-primary mb-2">Ash asks</p>
            <p className="text-xl sm:text-2xl font-medium tracking-[-0.02em] leading-snug">
              You built an order service in Node.js. If a payment request times out halfway, how do you make sure the customer isn&apos;t charged twice?
            </p>
          </div>
        </div>
        <p className="mt-5 text-center text-sm text-zinc-500">Job description and resume questions are included in the Interview Pack.</p>

        <div className="max-w-5xl mx-auto mt-14 grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-100 border-y border-zinc-100">
          {questionTypes.map((t) => (
            <div key={t.title} className="py-8 md:px-8 md:first:pl-0 md:last:pr-0">
              <h3 className="text-xl font-medium">{t.title}</h3>
              <p className="mt-1.5 text-zinc-500 leading-relaxed">{t.desc}</p>
              <p className="mt-5 leading-relaxed">{t.example}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── A real exchange ──────────────────────────────────────────── */}
      <section className={section}>
        <h2 className={heading}>Feedback you can use</h2>
        <p className={lead}>An example answer, what Ash asked next, and the score.</p>
        <div className="rise max-w-6xl mx-auto mt-12 rounded-3xl p-3 sm:p-14 sky">
          <div className="dark max-w-4xl mx-auto rounded-2xl bg-background/90 text-foreground shadow-2xl shadow-black/40 ring-1 ring-white/10 p-6 sm:p-10">
            <p className="text-sm text-zinc-500">Amazon, SWE Intern</p>
            <p className="mt-2 text-xl sm:text-2xl font-medium tracking-tight leading-snug text-balance">
              Tell me about a time you had to deliver a project under a tight deadline.
            </p>
            <div className="mt-8 grid md:grid-cols-[1.5fr_1fr] gap-8 md:gap-12">
              <div className="space-y-6 leading-relaxed">
                <div>
                  <p className="text-sm text-zinc-500 mb-1">You</p>
                  <p>I had three days to ship a feature before the release. I drew up a quick MoSCoW list, cut two edge cases, and shipped the core on time.</p>
                </div>
                <div>
                  <p className="text-sm text-primary mb-1">Ash</p>
                  <p>What was the measurable outcome of shipping on time, and what would have happened if you&apos;d missed it?</p>
                </div>
              </div>
              <div className="border-t md:border-t-0 md:border-l border-zinc-200 pt-6 md:pt-0 md:pl-10">
                <p className="text-6xl font-medium tracking-[-0.05em] leading-none">8<span className="text-xl tracking-normal text-zinc-400"> / 10</span></p>
                <p className="mt-6 font-medium">Strong</p>
                <p className="text-zinc-500 leading-relaxed">Clear ownership, structured prioritization.</p>
                <p className="mt-4 font-medium">Improve</p>
                <p className="text-zinc-500 leading-relaxed">Quantify the impact. What was the business outcome?</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Comparison ───────────────────────────────────────────────── */}
      <section className={section}>
        <h2 className={heading}>A list of questions can&apos;t push back</h2>
        <div className={`${panel} max-w-4xl mx-auto mt-12 px-5 sm:px-10 py-6`}>
          <table className="w-full text-sm sm:text-base">
            <thead>
              <tr className="text-xs sm:text-sm text-zinc-500 align-bottom">
                <td className="pb-4" />
                <th scope="col" className="pb-4 px-1 pt-4 rounded-t-xl bg-primary/10 font-medium text-foreground w-[19%]">Hirehearsal</th>
                <th scope="col" className="pb-4 px-1 font-normal w-[19%]">Question lists</th>
                <th scope="col" className="pb-4 px-1 font-normal w-[19%]">Human mock</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((r) => (
                <tr key={r.point} className="border-t border-zinc-100">
                  <th scope="row" className="py-4 pr-3 text-left font-normal">{r.point}</th>
                  <td className="bg-primary/10"><Mark yes={r.us} /></td>
                  <td><Mark yes={r.lists} /></td>
                  <td><Mark yes={r.human} /></td>
                </tr>
              ))}
              <tr className="border-t border-zinc-100 text-center text-xs sm:text-sm">
                <th scope="row" className="py-4 pr-3 text-left font-normal text-sm sm:text-base">Price</th>
                <td className="rounded-b-xl bg-primary/10 font-medium text-primary">$17 for 5</td>
                <td className="text-zinc-500">Often free</td>
                <td className="text-zinc-500">Often $100 or more</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Countdown Kit ────────────────────────────────────────────── */}
      <section className={section}>
        <h2 className={heading}>The Interview Countdown Kit</h2>
        <p className={lead}>Seven documents tailored to your company and role, ready before you walk in. Included in the Interview Pack.</p>
        <dl className={`${panel} max-w-5xl mx-auto mt-12 p-7 sm:p-10 grid sm:grid-cols-2 gap-x-12 gap-y-7`}>
          {countdownKit.map(({ title, desc }) => (
            <div key={title}>
              <dt className="font-medium">{title}</dt>
              <dd className="mt-1 text-[15px] text-zinc-500 leading-relaxed">{desc}</dd>
            </div>
          ))}
          <div className="self-center"><Link href="/pricing" className={primaryLink}>Get all 7 for $17</Link></div>
        </dl>
      </section>

      {/* ── Pricing ──────────────────────────────────────────────────── */}
      <section className={section}>
        <h2 className={heading}>Start free. Go all in for $17.</h2>
        <p className={lead}>One payment, 30 days, everything you need. No auto-renewal.</p>
        <div className="max-w-5xl mx-auto mt-12 grid md:grid-cols-3 gap-4 sm:gap-6">
          <Plan name="Free" price="$0" note="No card needed" items={["2 interviews a month", "19 companies, or add your own", "A score for every answer"]}>
            <Link href="/login" className={quietLink}>Start free</Link>
          </Plan>
          <Plan name="Interview Pack" price="$17" note="One-time payment, lasts 30 days" items={["5 interviews", "Questions from your job description and resume", "Full feedback and follow-ups", "All 7 Countdown Kit documents"]} featured>
            <Link href="/pricing" className={primaryLink}>Get the Interview Pack</Link>
          </Plan>
          <Plan name="Unlimited, coming soon" price="$25" note="Per month" items={["Unlimited interviews", "Everything in the Pack"]}>
            <Link href="/pricing" className={quietLink}>Join the waitlist</Link>
          </Plan>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────── */}
      <section className={section}>
        <h2 className={heading}>Questions people ask</h2>
        <div className="max-w-3xl mx-auto mt-10">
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
      <section className="px-4 sm:px-6 pt-16 pb-24">
        <div className="rise max-w-6xl mx-auto rounded-3xl border border-zinc-100 bg-[radial-gradient(60%_80%_at_50%_0%,hsl(var(--primary)/0.16),transparent)] px-6 py-20 sm:py-28 text-center">
          <VoiceLine active className="mb-10 h-20 sm:h-28 gap-[2px] sm:gap-1.5" />
          <h2 className={`${heading} sm:text-6xl lg:text-7xl`}>The offer is yours to take</h2>
          <p className={`${lead} mb-9`}>Pick your company, answer a question and see where you stand.</p>
          <Link href="/login" className="glossy h-12 px-8 rounded-xl text-base">Try free</Link>
        </div>
      </section>

    </div>
  );
}

// The part of the example that the question is about.
function Match({ children }: { children: React.ReactNode }) {
  return <mark className="rounded bg-primary/15 px-1 py-0.5 text-foreground box-decoration-clone">{children}</mark>;
}

function Step({ title, desc, wide, children }: { title: string; desc: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`${panel} min-w-0 p-6 sm:p-8 flex flex-col ${wide ? "md:col-span-3" : "md:col-span-2"}`}>
      <div className="flex items-center justify-center min-h-[12rem] flex-1">{children}</div>
      <p className="mt-6 leading-relaxed text-zinc-500">
        <span className="font-medium text-foreground">{title}</span> {desc}
      </p>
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
    <div className={`rise rounded-3xl border p-7 sm:p-8 flex flex-col ${featured ? "border-primary bg-card" : "border-zinc-100 bg-zinc-50"}`}>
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
