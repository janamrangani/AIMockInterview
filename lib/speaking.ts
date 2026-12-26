// lib/speaking.ts: how an answer sounded, worked out from its length and wording. No AI involved.

/** How long someone spoke, and how many words the microphone heard. */
export type Speaking = { seconds: number; words: number };

export const countWords = (text: string) => text.match(/\S+/g)?.length ?? 0;

const HABITS = ["you know", "i mean", "basically", "literally", "sort of", "to be honest"];

/** One or two short tips. Empty when there is too little speech to judge. */
export function speakingNotes({ seconds, words }: Speaking, text: string, isFollowUp: boolean) {
  const pace = seconds >= 10 && words >= 20 ? Math.round((words / seconds) * 60) : null;
  const tips: string[] = [];

  // A first answer is best at about one to two minutes. Follow-ups should be quicker.
  if (isFollowUp) {
    if (seconds > 90) tips.push("That's long for a follow-up. Aim for under a minute.");
  } else if (seconds < 30) tips.push("That was short. Aim for one to two minutes, with a real example.");
  else if (seconds > 150) tips.push("That was long. Aim for one to two minutes, and get to the result sooner.");

  if (pace !== null && pace > 175) tips.push("You spoke fast. Slow down so each point lands.");
  if (pace !== null && pace < 100) tips.push("You spoke slowly. Shorter pauses will sound more sure.");

  const lower = text.toLowerCase();
  const [habit, times] = HABITS.map((h) => [h, lower.match(new RegExp(`\\b${h}\\b`, "g"))?.length ?? 0] as const)
    .sort((a, b) => b[1] - a[1])[0];
  if (times >= 3) tips.push(`You said "${habit}" ${times} times.`);

  if (!tips.length && pace !== null) tips.push(isFollowUp ? "Good pace." : "Good length and pace.");
  return { pace, tips };
}

/** What the browser sent, or null if it can't be right. */
export function readSpeaking(value: unknown): Speaking | null {
  const { seconds, words } = (value ?? {}) as Partial<Speaking>;
  if (!Number.isInteger(seconds) || !Number.isInteger(words)) return null;
  return seconds! > 0 && words! > 0 && seconds! <= 3600 && words! <= 20000 ? { seconds: seconds!, words: words! } : null;
}
