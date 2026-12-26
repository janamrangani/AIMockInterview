# Hirehearsal

Practice job interviews with Ash, an AI interviewer, by voice or on a video call. Ash asks real questions, digs into weak answers, then scores each one and says what to fix.

**Live site: [hirehearsal.vercel.app](https://hirehearsal.vercel.app)**

![The Hirehearsal home page, with Ash on a video call](docs/home.jpg)

## What it does

- **Three kinds of question.** Behavioral (your past work), technical (the skills the job needs, explained out loud) and coding (solved in an editor).
- **Built for one job.** Questions follow the style of 19 companies, or one you type in. Interview Pack users can add a job description and a resume.
- **Voice or video call.** Ash speaks each question, and answers can be spoken or typed. The camera picture never leaves the visitor's screen.
- **Follow-ups.** Up to 2 per question when an answer is vague or wrong.
- **Feedback.** A score out of 10, what was strong and what to improve, with every question, follow-up and answer saved to review later.
- **Speaking feedback.** The length and pace of each spoken answer, with a short tip.
- **Progress.** Scores over time and an average for each kind of question.
- **Countdown Kit.** Seven documents for the days before an interview, such as a LinkedIn rewrite and a thank-you email.

## Plans

| Plan | Price | Includes |
|---|---|---|
| Free | $0 | 2 interviews a month, with scores |
| Interview Pack | $17 once | 5 interviews in 30 days, job description and resume questions, follow-ups, full feedback, Countdown Kit |
| Unlimited | $25 a month | Coming soon |

Each interview has up to 10 questions.

## Built with

Next.js 14, React, TypeScript and Tailwind CSS. Supabase for accounts and data, OpenAI for questions, feedback and Ash's voice, Stripe for payments, and Vercel for hosting.

## Run it on your computer

You need [Node.js](https://nodejs.org) and accounts with Supabase, OpenAI and Stripe.

1. Install the packages:
   ```bash
   npm install
   ```
2. Create a Supabase project, then run [`supabase/schema.sql`](supabase/schema.sql) in its SQL editor.
3. Copy the settings file and fill in your own keys. Never upload `.env.local`.
   ```bash
   cp .env.example .env.local
   ```
4. Start the site, then open http://localhost:3000:
   ```bash
   npm run dev
   ```

To test payments, use Stripe's test mode and send the `checkout.session.completed` event to `/api/webhook`.

## Where things are

| Path | What's there |
|---|---|
| `app/page.tsx` | Home page |
| `app/start`, `app/session` | Starting and doing an interview |
| `app/review`, `app/history`, `app/dashboard` | Past interviews and scores |
| `app/kit`, `app/pricing`, `app/profile` | Countdown Kit, plans, account and resume |
| `app/api` | Server code: questions, follow-ups, feedback, voice, payments |
| `app/components` | Shared parts, including Ash and the call screen |
| `lib/prompts.ts` | The instructions behind the questions and feedback |
| `lib/ai.ts` | Every call to OpenAI |
| `supabase/schema.sql` | The full database setup |

The other files in `supabase/` are updates for databases made before those features existed. A new database only needs `schema.sql`.

## Publishing

Vercel publishes every change on the `main` branch. If a change needs a database update, run its SQL in Supabase first.
