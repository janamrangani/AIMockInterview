// Works out which sounds a sentence is made of, so the interviewer's lips can follow it.
// Server only: the dictionary is far too big to send to a phone.
import { dictionary } from "cmu-pronouncing-dictionary";
import type { SaidWord } from "./lip-sync";

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

function numberWords(n: number): string[] {
  if (n < 20) return [ONES[n]];
  if (n < 100) return [TENS[Math.floor(n / 10)], ...(n % 10 ? [ONES[n % 10]] : [])];
  if (n < 1000) return [ONES[Math.floor(n / 100)], "hundred", ...(n % 100 ? numberWords(n % 100) : [])];
  for (const [size, name] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]] as const) {
    if (n >= size) return [...numberWords(Math.floor(n / size)), name, ...(n % size ? numberWords(n % size) : [])];
  }
  return [];
}

// A rough guess for words that aren't in the dictionary, such as names. Close enough for lips.
const LETTERS: [RegExp, string][] = [
  [/^(tion|sion)/, "SH AH N"], [/^igh/, "AY"], [/^(ch|tch)/, "CH"], [/^sh/, "SH"], [/^th/, "TH"], [/^ph/, "F"], [/^ck/, "K"], [/^ng/, "NG"], [/^qu/, "K W"], [/^wh/, "W"],
  [/^(ee|ea|ie)/, "IY"], [/^(oo|ew|ue)/, "UW"], [/^(ai|ay|ei|ey)/, "EY"], [/^(ou|ow)/, "AW"], [/^(oa|oe)/, "OW"], [/^(oi|oy)/, "OY"], [/^(au|aw)/, "AO"],
  [/^ar/, "AA R"], [/^or/, "AO R"], [/^(er|ir|ur)/, "ER"], [/^([bdfglmnprst])\1/, ""], [/^e$/, ""], [/^y$/, "IY"], [/^x/, "K S"],
];
const LETTER: Record<string, string> = {
  a: "AE", b: "B", c: "K", d: "D", e: "EH", f: "F", g: "G", h: "HH", i: "IH", j: "JH", k: "K", l: "L", m: "M",
  n: "N", o: "AA", p: "P", q: "K", r: "R", s: "S", t: "T", u: "AH", v: "V", w: "W", y: "Y", z: "Z",
};

function guess(word: string): string {
  const sounds: string[] = [];
  for (let rest = word; rest; ) {
    const rule = LETTERS.find(([pattern]) => pattern.test(rest));
    // A doubled letter is one sound: skip the first and read the second.
    const size = rule ? (rule[1] || rest.length === 1 ? rest.match(rule[0])![0].length : 1) : 1;
    const heard = rule ? rule[1] : LETTER[rest[0]];
    if (heard) sounds.push(heard);
    rest = rest.slice(size);
  }
  return sounds.join(" ");
}

const known = (word: string) => (Object.hasOwn(dictionary, word) ? dictionary[word].replace(/\d/g, "") : null);

function soundsOf(word: string): string[] {
  if (/^\d+$/.test(word)) {
    return (word.length < 12 ? numberWords(Number(word)) : [...word].map((d) => ONES[Number(d)])).map((w) => known(w)!);
  }
  const lower = word.toLowerCase();
  // The article, not the letter.
  if (lower === "a") return ["AH"];
  const found = known(lower) ?? known(lower.replace(/'s$/, "")) ;
  if (found) return [found];
  // Short names in capitals are usually spelled out, like SQL.
  if (/^[A-Z]{2,5}s?$/.test(word)) return [...word.replace(/s$/, "").toLowerCase()].map((letter) => known(letter)!);
  const plain = guess(lower.replace(/[^a-z]/g, ""));
  return plain ? [plain] : [];
}

/** The sounds of every word in a line, and whether a pause is likely after it. */
export function pronounce(text: string): SaidWord[] {
  const said: SaidWord[] = [];
  const parts = text
    .replace(/[’‘]/g, "'")
    .replace(/(\d),(?=\d{3})/g, "$1")
    .match(/[A-Za-z]+(?:'[A-Za-z]+)*|\d+|[.,;:?!—–]+|\n+/g) ?? [];
  for (const part of parts) {
    if (/^[A-Za-z\d]/.test(part)) soundsOf(part).forEach((sounds) => said.push([sounds, 0]));
    else if (said.length) said[said.length - 1][1] = /[.?!\n]/.test(part) ? 2 : 1;
  }
  return said;
}
