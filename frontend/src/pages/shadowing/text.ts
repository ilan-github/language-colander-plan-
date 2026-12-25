import type { Line } from "../../api";

// Lines carry a word-by-word `literal` such as "(I) would-like a coffee". A "(I)" marks a
// word that Portuguese leaves implicit, so it belongs to the next token. When the tokens
// then line up one-to-one with the Portuguese words, each word gets its own gloss.
export function glossWords(line: Line, wordCount: number): string[] | null {
  if (!line.literal) return null;
  const tokens: string[] = [];
  let pending = "";
  for (const raw of line.literal.split(/\s+/).filter(Boolean)) {
    if (raw.startsWith("(") && raw.endsWith(")")) {
      pending += `${raw} `;
      continue;
    }
    tokens.push(pending + raw);
    pending = "";
  }
  if (pending) tokens.push(pending.trim());
  if (tokens.length !== wordCount) return null;
  return tokens.map((token) => token.replace(/[.,;:!?]+$/, ""));
}

export function normalize(word: string): string {
  return word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const FUNCTION_WORDS = new Set(
  "a o as os um uma uns umas de do da dos das e em no na nos nas se que por para com ao à é sou".split(" ").map(normalize),
);

export interface Feedback {
  score: number;
  words: { text: string; heard: boolean }[];
  praise: string[];
  focus: string | null;
  tier: "silent" | "start" | "good" | "great";
}

// Longest common subsequence between the target words and what the recogniser heard,
// so one missing word does not hide everything after it.
function heardFlags(expected: string[], spoken: string[]): boolean[] {
  const table = Array.from({ length: expected.length + 1 }, () =>
    new Array<number>(spoken.length + 1).fill(0),
  );
  for (let i = expected.length - 1; i >= 0; i--) {
    for (let j = spoken.length - 1; j >= 0; j--) {
      table[i][j] =
        expected[i] === spoken[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const heard = new Array<boolean>(expected.length).fill(false);
  let i = 0;
  let j = 0;
  while (i < expected.length && j < spoken.length) {
    if (expected[i] === spoken[j]) {
      heard[i] = true;
      i++;
      j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return heard;
}

// Picks the words that make the best praise and the single word worth practising next.
// Meaningful words (not articles or prepositions) come first, longest first.
export function giveFeedback(target: string[], transcript: string): Feedback {
  const expected = target.map(normalize);
  const spoken = transcript.split(/\s+/).map(normalize).filter(Boolean);
  if (!spoken.length) return { score: 0, words: [], praise: [], focus: null, tier: "silent" };

  const heard = heardFlags(expected, spoken);
  const byImportance = (a: number, b: number) =>
    Number(FUNCTION_WORDS.has(expected[a])) - Number(FUNCTION_WORDS.has(expected[b])) ||
    expected[b].length - expected[a].length ||
    a - b;
  const indexes = (wanted: boolean) =>
    expected.map((_, i) => i).filter((i) => heard[i] === wanted && expected[i]).sort(byImportance);
  const clean = (i: number) => target[i].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

  const hits = indexes(true);
  const misses = indexes(false);
  const ratio = hits.length / Math.max(hits.length + misses.length, 1);
  return {
    score: Math.round(ratio * 100),
    words: target.map((text, i) => ({ text, heard: heard[i] })),
    praise: hits.slice(0, 3).map(clean),
    focus: misses.length ? clean(misses[0]) : null,
    tier: ratio === 1 ? "great" : ratio >= 0.5 ? "good" : "start",
  };
}

