import type { Screen } from '../core/cut.ts';
import { profiles } from '../core/cut.ts';

export const LINE = 21;

/** Everything on the sheet, in CSS pixels, from the width the page gives it. */
export interface Layout {
  width: number;
  /** The post is set at feed size and enlarged as a whole, so its lines break as they do there. */
  scale: number;
  start: number;
  column: number;
  /** Room for pencil notes beside the text. Zero on a phone, where they are listed below. */
  margin: number;
  /** Where the first line of the post begins. */
  top: number;
  /** Where the crease runs, in the blank band between two lines. */
  crease: number;
  /** Height of the whole sheet when it lies flat. */
  height: number;
}

/** The blank band between two lines, just under the longest descender. */
export const creaseAfter = (lines: number, top: number, scale: number) => top + (lines * LINE - 1) * scale;

export function layoutSheet(width: number, screen: Screen, lines: number, folded: boolean): Layout {
  const wide = width >= 640;
  const start = wide ? 46 : 11;
  const end = wide ? 26 : 11;
  const margin = wide ? Math.min(224, width * 0.27) : 0;
  const gap = wide ? 28 : 0;
  const column = width - start - end - margin - gap;
  const profile = profiles[screen];
  const scale = column / profile.width;
  const top = wide ? 122 : 70 + 5 * scale;
  const foot = wide ? 54 : 34;
  const body = Math.max(lines, folded ? 0 : profile.lines) * LINE * scale;
  return {
    width,
    scale,
    start,
    column,
    margin,
    top,
    crease: creaseAfter(profile.lines, top, scale),
    height: top + body + foot,
  };
}
