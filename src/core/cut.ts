import { graphemes } from './graphemes.ts';
import type { Line, Measure } from './lines.ts';

export type Screen = 'phone' | 'desktop';

export interface Profile {
  /** Lines the feed shows before the link that opens the rest. */
  lines: number;
  /** Text column in CSS pixels, at 14px type on 21px lines. */
  width: number;
}

/**
 * An estimate, not a specification. Type size, line height and side padding were measured on the
 * public embed page on 24 December 2026, in a 390px phone and a 555px card. The three lines come
 * from saved feed markup and other tools, which do not all agree. The README has the details.
 */
export const profiles: Record<Screen, Profile> = {
  phone: { lines: 3, width: 356 },
  desktop: { lines: 3, width: 521 },
};

export interface Cut {
  /** Everything before this offset is shown, everything from it on is hidden. */
  at: number;
  /** Index of the last line that is shown. */
  line: number;
}

/**
 * Where the feed stops. The link that opens the rest sits at the end of the last visible line and
 * takes its room from it. Null when the whole post is shown.
 */
export function findCut(
  text: string,
  lines: readonly Line[],
  profile: Profile,
  more: string,
  measure: Measure,
): Cut | null {
  const line = profile.lines - 1;
  const last = lines[line];
  if (!last || text.slice(last.end).trim() === '') return null;

  const ink = text.slice(last.start, last.inkEnd);
  if (measure(ink + more) <= profile.width) return { at: last.end, line };

  let at = last.start;
  for (const cluster of graphemes(ink)) {
    const shown = text.slice(last.start, at + cluster.length);
    if (measure(shown.trimEnd() + more) > profile.width) break;
    at += cluster.length;
  }
  return { at, line };
}

export function split(text: string, cut: Cut | null): { visible: string; hidden: string } {
  const at = cut?.at ?? text.length;
  return { visible: text.slice(0, at), hidden: text.slice(at) };
}
