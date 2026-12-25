export interface DiffPart {
  text: string;
  changed: boolean;
}

// Word-level diff between what the learner wrote and the corrected text. Returns the parts
// to show on each side; `changed` marks words removed from the original or added in the fix.
export function diffWords(original: string, corrected: string): { before: DiffPart[]; after: DiffPart[] } {
  const a = original.match(/\S+/g) ?? [];
  const b = corrected.match(/\S+/g) ?? [];

  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const before: DiffPart[] = [];
  const after: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      before.push({ text: a[i++], changed: false });
      after.push({ text: b[j++], changed: false });
    } else if (j >= b.length || (i < a.length && table[i + 1][j] >= table[i][j + 1])) {
      before.push({ text: a[i++], changed: true });
    } else {
      after.push({ text: b[j++], changed: true });
    }
  }
  return { before, after };
}
