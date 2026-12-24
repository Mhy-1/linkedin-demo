import { runChecks } from './core/checks.ts';
import type { Check } from './core/checks.ts';
import { findCut, profiles } from './core/cut.ts';
import type { Cut, Screen } from './core/cut.ts';
import { firstStrong } from './core/direction.ts';
import type { Direction } from './core/direction.ts';
import { countCharacters, countWords } from './core/graphemes.ts';
import { breakLines } from './core/lines.ts';
import type { Line, Measure } from './core/lines.ts';

export type PostState = 'empty' | 'folded' | 'whole';

export interface Reading {
  lines: Line[];
  cut: Cut | null;
  state: PostState;
  count: { shown: number; hidden: number };
}

export interface Post {
  text: string;
  screen: Screen;
  readings: Record<Screen, Reading>;
  /** What the chosen screen shows. */
  reading: Reading;
  checks: Check[];
  characters: number;
}

export function readPost(text: string, screen: Screen, more: string, measure: Measure): Post {
  const read = (on: Screen): Reading => {
    const lines = breakLines(text, profiles[on].width, measure);
    const cut = findCut(text, lines, profiles[on], more, measure);
    const state = text.trim() === '' ? 'empty' : cut ? 'folded' : 'whole';
    return { lines, cut, state, count: countWords(text, cut?.at) };
  };
  const readings = { phone: read('phone'), desktop: read('desktop') };
  const reading = readings[screen];
  return {
    text,
    screen,
    readings,
    reading,
    checks: runChecks(text, reading.lines, reading.cut),
    characters: countCharacters(text),
  };
}

/** Index of the line that holds the last character before `at`. */
export function lineBefore(lines: readonly Line[], at: number): number {
  const next = lines.findIndex((line) => line.start >= at);
  return Math.max(0, (next === -1 ? lines.length : next) - 1);
}

/** The direction a line takes from the paragraph it belongs to. */
export function directionAt(text: string, at: number): Direction {
  const start = text.lastIndexOf('\n', at - 1) + 1;
  const end = text.indexOf('\n', start);
  return firstStrong(text.slice(start, end === -1 ? undefined : end)) ?? 'ltr';
}
