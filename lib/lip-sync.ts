// Works out what the mouth should do at every moment of a recording, from the words being said.
export const SHAPES = ["smile", "closed", "small", "ah", "ee", "oo", "fv", "oh"] as const;
type Shape = (typeof SHAPES)[number];

/** A word that is said: its sounds in ARPAbet, such as "T EH L", and the pause after it: 0 none, 1 short, 2 long. */
export type SaidWord = [sounds: string, pause: 0 | 1 | 2];
export type Track = { step: number; mouth: Float32Array; loud: Float32Array; length: number };

// How much of each shape is kept; the rest becomes "small", a slightly open mouth.
const CALM = [1, 1, 1, 0.62, 0.5, 0.88, 0.9, 0.78];
const RATE = 48000;
const STEP = 0.01;
// What it costs to pause, or not to, at each kind of gap between words: nothing written, a comma, the end of a sentence.
const PAUSE_COST = [8, 0, 0];
const NO_PAUSE_COST = [0, 1.5, 6];
const LENGTH_COST = 4;

type Kind = "vowel" | "hum" | "hiss" | "soft" | "stop";
// kind: how it sounds, for finding it in the recording. pull: how strongly it insists on its own mouth shape.
type Sound = { kind: Kind; pull: number; length: number; shapes: Partial<Record<Shape, number>>[] };
const sound = (kind: Kind, pull: number, length: number, ...shapes: Sound["shapes"]): Sound => ({ kind, pull, length, shapes });

const lips = sound("stop", 4.5, 0.07, { closed: 1 });
const tip = sound("stop", 0.5, 0.06, { small: 1 });
const back = sound("stop", 0.3, 0.07, { small: 1 });
const teeth = sound("soft", 2.6, 0.08, { fv: 1 });
const tongue = sound("soft", 0.8, 0.06, { small: 0.8, ee: 0.2 });
const s = sound("hiss", 1.1, 0.09, { ee: 0.55, small: 0.45 });
const sh = sound("hiss", 1.4, 0.09, { oo: 0.6, small: 0.4 });
const SOUNDS: Record<string, Sound> = {
  P: lips, B: lips, M: { ...lips, kind: "hum" }, F: teeth, V: teeth,
  T: tip, D: tip, N: { ...tip, kind: "hum" }, L: { ...tip, kind: "hum", pull: 0.6 }, K: back, G: back, NG: { ...back, kind: "hum" },
  HH: { ...back, kind: "soft", pull: 0.15, length: 0.05 }, TH: tongue, DH: { ...tongue, length: 0.05 },
  S: s, Z: s, SH: sh, ZH: sh, CH: sh, JH: sh,
  W: sound("hum", 2, 0.07, { oo: 1 }), R: sound("hum", 0.9, 0.06, { oo: 0.4, small: 0.6 }), Y: sound("hum", 0.6, 0.05, { ee: 0.5, small: 0.5 }),
  AA: sound("vowel", 1, 0.12, { ah: 0.85, small: 0.15 }), AE: sound("vowel", 1, 0.12, { ah: 0.7, ee: 0.3 }), AH: sound("vowel", 0.8, 0.08, { small: 0.5, ah: 0.5 }),
  AO: sound("vowel", 1.2, 0.12, { oh: 1 }), EH: sound("vowel", 1, 0.1, { ah: 0.45, small: 0.35, ee: 0.2 }), ER: sound("vowel", 1, 0.11, { oo: 0.35, small: 0.65 }),
  IH: sound("vowel", 0.9, 0.08, { small: 0.65, ee: 0.35 }), IY: sound("vowel", 1.1, 0.11, { ee: 0.8, small: 0.2 }),
  UH: sound("vowel", 1, 0.08, { oo: 0.5, small: 0.5 }), UW: sound("vowel", 1.4, 0.11, { oo: 1 }),
  AW: sound("vowel", 1.2, 0.17, { ah: 0.8, small: 0.2 }, { oo: 0.8, oh: 0.2 }), AY: sound("vowel", 1.1, 0.17, { ah: 0.8, small: 0.2 }, { ee: 0.5, small: 0.5 }),
  EY: sound("vowel", 1.1, 0.15, { ah: 0.3, ee: 0.4, small: 0.3 }, { ee: 0.75, small: 0.25 }), OW: sound("vowel", 1.4, 0.15, { oh: 1 }, { oo: 1 }),
  OY: sound("vowel", 1.3, 0.17, { oh: 1 }, { ee: 0.6, small: 0.4 }),
};

// How loud and how hissy the recording is, every hundredth of a second.
function listen(samples: Float32Array) {
  const hop = RATE * STEP;
  const length = Math.ceil(samples.length / hop);
  const loud = new Float32Array(length), hiss = new Float32Array(length);
  for (let f = 0; f < length; f++) {
    const from = Math.max(1, Math.floor((f - 0.5) * hop)), to = Math.min(samples.length, Math.floor((f + 1.5) * hop));
    let sum = 0, change = 0;
    for (let i = from; i < to; i++) {
      sum += samples[i] ** 2;
      change += (samples[i] - samples[i - 1]) ** 2;
    }
    loud[f] = Math.min(1, Math.sqrt(sum / Math.max(1, to - from)) / 0.12);
    // Sharp sounds change quickly from one sample to the next.
    hiss[f] = sum ? Math.min(1, Math.sqrt(change / sum) / 0.6) : 0;
  }
  // Loudness compared with the syllables around it, so quiet words are heard as clearly as loud ones.
  const relative = loud.map((value, f) => {
    let peak = 0.12;
    for (let g = Math.max(0, f - 18); g <= Math.min(length - 1, f + 18); g++) peak = Math.max(peak, loud[g]);
    return value / peak;
  });
  return { loud, relative, hiss, length };
}

// How badly a sound fits a moment of the recording. Lower is better.
function misfit(kind: Kind | "quiet", loud: number, hiss: number) {
  switch (kind) {
    case "quiet": return loud * 5;
    case "vowel": return (1 - Math.min(1, loud * 1.3)) * 1.4 + hiss * 1.5;
    case "hum": return Math.abs(loud - 0.5) * 0.9 + hiss * 1.4;
    case "stop": return loud * 1.3;
    case "soft": return loud * 0.9 + (1 - hiss) * 0.3;
    case "hiss": return (1 - hiss) * 2.2;
  }
}

type Unit = { sound: Sound | null; pause: number };

// Finds where in the recording each sound is said. The words are known, so only the timing has to be worked out:
// every sound should land where the recording sounds like it, and last about as long as it normally does.
function align(units: Unit[], loud: Float32Array, relative: Float32Array, hiss: Float32Array, length: number) {
  // Running totals, so the misfit of any stretch is one subtraction.
  const totals = {} as Record<Kind | "quiet", Float32Array>;
  for (const kind of ["quiet", "vowel", "hum", "stop", "soft", "hiss"] as const) {
    const total = (totals[kind] = new Float32Array(length + 1));
    for (let f = 0; f < length; f++) total[f + 1] = total[f] + misfit(kind, kind === "quiet" ? loud[f] : relative[f], hiss[f]);
  }
  const voiced = loud.reduce((sum, value) => sum + (value > 0.06 ? 1 : 0), 0);
  const usual = units.reduce((sum, { sound }) => sum + (sound?.length ?? 0) / STEP, 0);
  const pace = Math.min(2, Math.max(0.5, voiced / Math.max(1, usual)));

  let before = new Float32Array(length + 1).fill(Infinity);
  before[0] = 0;
  const lasted = units.map(() => new Uint16Array(length + 1));
  units.forEach(({ sound, pause }, n) => {
    const now = new Float32Array(length + 1).fill(Infinity);
    if (!sound) {
      const total = totals.quiet;
      let from = 0;
      let best = Infinity;
      for (let t = 0; t <= length; t++) {
        // A pause can be any length, so remember only the best place to start it.
        const open = before[t] - total[t] + PAUSE_COST[pause];
        now[t] = before[t] + NO_PAUSE_COST[pause];
        if (best + total[t] < now[t]) { now[t] = best + total[t]; lasted[n][t] = t - from; }
        if (open < best) { best = open; from = t; }
      }
    } else {
      const total = totals[sound.kind];
      const expected = (sound.length / STEP) * pace;
      const longest = Math.min(length, Math.ceil(expected * 4));
      const price = Array.from({ length: longest + 1 }, (_, d) => LENGTH_COST * Math.log(Math.max(d, 1) / expected) ** 2);
      for (let t = 2; t <= length; t++) for (let d = 2; d <= longest && d <= t; d++) {
        const cost = before[t - d] + total[t] - total[t - d] + price[d];
        if (cost < now[t]) { now[t] = cost; lasted[n][t] = d; }
      }
    }
    before = now;
  });

  const at = new Int16Array(length);
  for (let n = units.length - 1, t = length; n >= 0; n--) {
    const d = lasted[n][t];
    at.fill(n, t - d, t);
    t -= d;
  }
  return at;
}

/** Finds the best place for every sound, then turns the sounds into smoothly blended mouth shapes. */
export function makeTrack(samples: Float32Array, words: SaidWord[]): Track {
  const { loud, relative, hiss, length } = listen(samples);
  const units: Unit[] = [{ sound: null, pause: 1 }];
  words.forEach(([sounds, pause]) => {
    for (const name of sounds.split(" ")) units.push({ sound: SOUNDS[name], pause: 0 });
    units.push({ sound: null, pause });
  });
  const at = align(units, loud, relative, hiss, length);

  // Each sound pulls the mouth toward its shape, before and after itself, the way real lips prepare for what's next.
  const count = SHAPES.length;
  const raw = new Float32Array(length * count), pull = new Float32Array(length);
  for (let f = 0; f < length; f++) {
    const slot = units[at[f]];
    if (!slot.sound) {
      // Between phrases his mouth rests with a trace of a smile.
      raw[f * count] = 0.25;
      raw[f * count + 1] = 0.35;
      pull[f] = 0.6;
      continue;
    }
    let first = f, last = f;
    while (first > 0 && at[first - 1] === at[f]) first--;
    while (last < length - 1 && at[last + 1] === at[f]) last++;
    const { shapes, pull: strength } = slot.sound;
    const part = shapes.length > 1 && f - first > (last - first) * 0.5 ? shapes[1] : shapes[0];
    // Quiet vowels are said with a smaller mouth.
    const effort = slot.sound.kind === "vowel" ? 0.55 + 0.45 * Math.min(1, loud[f] * 2) : 1;
    pull[f] = strength;
    for (const [shape, amount] of Object.entries(part)) raw[f * count + SHAPES.indexOf(shape as Shape)] += amount! * strength * effort;
    raw[f * count + 2] += strength * (1 - effort);
  }
  const reach = 14, spread = 4.6;
  const mouth = new Float32Array(length * count);
  for (let f = 0; f < length; f++) {
    let total = 0;
    for (let d = -reach; d <= reach; d++) {
      const g = f + d;
      if (g < 0 || g >= length) continue;
      const near = Math.exp(-(d * d) / (2 * spread * spread));
      total += pull[g] * near;
      for (let i = 0; i < count; i++) mouth[f * count + i] += raw[g * count + i] * near;
    }
    for (let i = 0; i < count; i++) mouth[f * count + i] /= total || 1;
    // In relaxed talking the mouth never quite reaches its full shapes.
    CALM.forEach((keep, i) => {
      const given = mouth[f * count + i] * (1 - keep);
      mouth[f * count + i] -= given;
      mouth[f * count + 2] += given;
    });
  }
  return { step: STEP, mouth, loud, length };
}

/** The mouth at a moment of the recording, written into `out`. */
export function readTrack(track: Track, seconds: number, out: number[]) {
  const place = Math.min(track.length - 1.001, Math.max(0, seconds / track.step));
  const f = Math.floor(place), between = place - f;
  for (let i = 0; i < SHAPES.length; i++) {
    out[i] = track.mouth[f * SHAPES.length + i] * (1 - between) + track.mouth[(f + 1) * SHAPES.length + i] * between;
  }
  return track.loud[f];
}
