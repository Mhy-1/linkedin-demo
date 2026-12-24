import { firstStrong, LRM, mostWords, paragraphs, RLM } from './direction.ts';
import type { Direction } from './direction.ts';
import type { Cut } from './cut.ts';
import { countCharacters, offsetAfter } from './graphemes.ts';
import { fakedRuns } from './letters.ts';
import type { Line } from './lines.ts';
import type { Patch } from './patch.ts';

export const CHARACTER_LIMIT = 3000;
/** A paragraph this many lines tall, or taller, is a wall of text. */
export const WALL_LINES = 8;

export type Check = { range: [start: number, end: number] } & (
  | { kind: 'opening-cut'; hiddenCharacters: number }
  | { kind: 'sentence-cut' }
  | { kind: 'link-shown'; count: number }
  | { kind: 'hashtags-shown'; count: number }
  | { kind: 'faked-letters'; count: number; fix: Patch }
  | { kind: 'direction-flip'; starts: Direction; fix: Patch }
  | { kind: 'wall'; lines: number }
  | { kind: 'too-long'; over: number }
);

export type CheckKind = Check['kind'];

const LINK = /(?:https?:\/\/|www\.)[^\s]+/giu;
const HASHTAG = /(?<![\p{L}\p{N}_&/])#[\p{L}\p{N}_\p{M}]+/gu;
const sentences = new Intl.Segmenter(undefined, { granularity: 'sentence' });

/**
 * Everything here can be verified from the text and the cut alone. Nothing is scored, and nothing
 * guesses how readers will react. The list follows the order of the text.
 */
export function runChecks(text: string, lines: readonly Line[], cut: Cut | null): Check[] {
  const checks: Check[] = [];
  const blocks = paragraphs(text);

  if (cut) {
    const opening = blocks.find(({ start, end }) => text.slice(start, end).trim() !== '');
    const openingEnd = opening && opening.start + text.slice(opening.start, opening.end).trimEnd().length;
    if (opening && openingEnd && openingEnd > cut.at) {
      checks.push({
        kind: 'opening-cut',
        range: [Math.max(opening.start, cut.at), openingEnd],
        hiddenCharacters: countCharacters(text.slice(Math.max(opening.start, cut.at), openingEnd)),
      });
    } else {
      // Said only when the opening itself survives, so that one cut never earns two marks.
      const broken = sentenceAcross(text, cut.at);
      if (broken) checks.push({ kind: 'sentence-cut', range: broken });
    }

    const visible = text.slice(0, cut.at);
    const links = tokens(text, LINK, cut.at);
    if (links) checks.push({ kind: 'link-shown', ...links });
    const tags = tokens(withoutLinks(visible), HASHTAG, cut.at);
    if (tags) checks.push({ kind: 'hashtags-shown', ...tags });
  }

  let line = 0;
  for (const { start, end } of blocks) {
    let height = 0;
    for (; line < lines.length && (lines[line] as Line).start <= end; line++)
      if ((lines[line] as Line).inkEnd > start) height++;
    const paragraph = text.slice(start, end);

    const runs = fakedRuns(paragraph);
    const [firstRun] = runs;
    const lastRun = runs.at(-1);
    if (firstRun && lastRun)
      checks.push({
        kind: 'faked-letters',
        range: [start + firstRun.at, start + lastRun.at + lastRun.remove.length],
        count: runs.reduce((sum, run) => sum + run.letters, 0),
        fix: runs.map(({ at, remove, insert }) => ({ at: at + start, remove, insert })),
      });

    const starts = firstStrong(paragraph);
    const reads = mostWords(paragraph);
    if (starts && reads && starts !== reads)
      checks.push({
        kind: 'direction-flip',
        range: [start, end],
        starts,
        fix: [{ at: start, remove: '', insert: reads === 'rtl' ? RLM : LRM }],
      });

    if (height >= WALL_LINES) checks.push({ kind: 'wall', range: [start, end], lines: height });
  }

  const over = countCharacters(text) - CHARACTER_LIMIT;
  if (over > 0)
    checks.push({ kind: 'too-long', range: [offsetAfter(text, CHARACTER_LIMIT), text.length], over });

  return checks.sort((a, b) => a.range[0] - b.range[0]);
}

function sentenceAcross(text: string, at: number): [number, number] | null {
  for (const { index, segment } of sentences.segment(text)) {
    const start = index + segment.length - segment.trimStart().length;
    const end = index + segment.trimEnd().length;
    if (start < at && at < end) return [start, end];
    if (index >= at) return null;
  }
  return null;
}

/** Same length as the text, so that offsets still point at the right place. */
const withoutLinks = (text: string) => text.replace(LINK, (link) => ' '.repeat(link.length));

function tokens(text: string, pattern: RegExp, before: number) {
  const found = Array.from(text.matchAll(pattern), (match) => ({
    start: match.index,
    end: match.index + match[0].length,
  })).filter(({ start }) => start < before);
  const [first] = found;
  const last = found.at(-1);
  return first && last
    ? { range: [first.start, last.end] as [number, number], count: found.length }
    : null;
}
