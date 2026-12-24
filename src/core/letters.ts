import { graphemes } from './graphemes.ts';
import type { Edit } from './patch.ts';

const MATHEMATICAL = /[\u{1D400}-\u{1D7FF}]/u;
/** Unicode kept these older symbols instead of repeating them, so faked alphabets borrow them. */
const BORROWED = /[ℂℊ-ℓℕℙ-ℝℤℨℬℭℯ-ℱℳℴ]/u;

export interface FakedRun extends Edit {
  /** How many letters a screen reader may spell out one by one. */
  letters: number;
}

/**
 * Words written with mathematical letters to look bold or italic. A lone ℝ or ℎ is real notation
 * and stays; it counts only next to other faked letters.
 */
export function fakedRuns(text: string): FakedRun[] {
  const runs: FakedRun[] = [];
  let run: { at: number; clusters: string[] } | null = null;
  let at = 0;

  const close = () => {
    if (run) {
      while (run.clusters.length && !isFaked(run.clusters.at(-1) as string)) run.clusters.pop();
      const letters = run.clusters.filter(isFaked);
      if (letters.length > 1 && letters.some((cluster) => MATHEMATICAL.test(cluster)))
        runs.push({
          at: run.at,
          remove: run.clusters.join(''),
          insert: run.clusters.map((cluster) => (isFaked(cluster) ? plain(cluster) : cluster)).join(''),
          letters: letters.length,
        });
    }
    run = null;
  };

  for (const cluster of graphemes(text)) {
    if (isFaked(cluster)) (run ??= { at, clusters: [] }).clusters.push(cluster);
    else if (run && /^[ '’.,:;!?&-]$/u.test(cluster)) run.clusters.push(cluster);
    else close();
    at += cluster.length;
  }
  close();
  return runs;
}

const isFaked = (cluster: string) => {
  const char = String.fromCodePoint(cluster.codePointAt(0) ?? 0);
  return MATHEMATICAL.test(char) || BORROWED.test(char);
};

const plain = (cluster: string) => {
  const char = String.fromCodePoint(cluster.codePointAt(0) ?? 0);
  return char.normalize('NFKC') + cluster.slice(char.length);
};
