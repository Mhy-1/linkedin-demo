import { paragraphs } from './direction.ts';
import { graphemes } from './graphemes.ts';

/** Width of a string on one line, in the same unit as the column width. */
export type Measure = (text: string) => number;

export interface Line {
  start: number;
  /** Where the next line starts, so spaces and the line break at the end belong to this line. */
  end: number;
  /** End of what can be seen: trailing spaces hang outside the column and never wrap. */
  inkEnd: number;
}

type Kind =
  | 'space'
  | 'glue'
  | 'open'
  | 'close'
  | 'stop'
  | 'quote'
  | 'hyphen'
  | 'dash'
  | 'longDash'
  | 'number'
  | 'ideograph'
  | 'follower'
  | 'letter';

const IDEOGRAPH =
  /^(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}|\p{Regional_Indicator}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}])/u;

function kindOf(cluster: string): Kind {
  const char = String.fromCodePoint(cluster.codePointAt(0) ?? 0);
  if (/[ \t\u2000-\u2006\u2008-\u200A\u3000]/u.test(char)) return 'space';
  if (/[\u00A0\u202F\u2007\u2060\uFEFF\u2011]/u.test(char)) return 'glue';
  if (/[\p{Ps}¡¿]/u.test(char)) return 'open';
  if (/[?…؛؟۔]/u.test(char)) return 'stop';
  if (/[、。，．！？：；」』）】〉》ーぁぃぅぇぉっゃゅょァィゥェォッャュョ々]/u.test(char)) return 'follower';
  if (/[\p{Pe}!,.:;،/]/u.test(char)) return 'close';
  if (/["'«»‘’“”‹›]/u.test(char)) return 'quote';
  if (char === '-') return 'hyphen';
  if (/[\u2010\u2012\u2013\u00AD]/u.test(char)) return 'dash';
  if (char === '\u2014') return 'longDash';
  if (/\p{Nd}/u.test(char)) return 'number';
  return IDEOGRAPH.test(cluster) ? 'ideograph' : 'letter';
}

/**
 * Whether a line may end between two neighbours. This is the part of the Unicode line breaking
 * rules (UAX #14) that social posts meet: spaces, hyphens, dashes, brackets, quotation marks,
 * emoji and East Asian text. Where browsers differ it follows Chromium and WebKit, which keep a
 * link whole at its slashes; Firefox does not. Dictionary scripts such as Thai are not covered.
 */
function mayBreak(before: Kind, after: Kind, beforeHyphen: Kind | null): boolean {
  if (after === 'space' || after === 'close' || after === 'stop' || after === 'follower')
    return false;
  if (before === 'space') return true;
  if (before === 'glue' || after === 'glue') return false;
  if (before === 'open' || before === 'quote' || after === 'quote') return false;
  if (after === 'hyphen' || after === 'dash') return false;
  if (before === 'hyphen')
    return after !== 'number' && beforeHyphen !== null && beforeHyphen !== 'space';
  if (before === 'longDash' || after === 'longDash') return before !== after;
  if (before === 'dash' || before === 'stop' || before === 'follower') return true;
  return before === 'ideograph' || after === 'ideograph';
}

interface Piece {
  /** Offsets inside the paragraph. A line may end at each of them. */
  end: number;
  inkEnd: number;
}

function unbreakable(paragraph: string): Piece[] {
  const pieces: Piece[] = [];
  let at = 0;
  let inkEnd = 0;
  let before: Kind | null = null;
  let beforeThat: Kind | null = null;
  for (const cluster of graphemes(paragraph)) {
    const kind = kindOf(cluster);
    if (before && mayBreak(before, kind, beforeThat)) pieces.push({ end: at, inkEnd });
    at += cluster.length;
    if (kind !== 'space') inkEnd = at;
    beforeThat = before;
    before = kind;
  }
  pieces.push({ end: at, inkEnd });
  return pieces;
}

/** No column holds more. Beyond this, the start of a string settles that the whole does not fit. */
const LONGEST_LINE = 256;

/** The last index before `count` that fits, taking `from` for granted: steps double, then close in. */
function lastFitting(from: number, count: number, fits: (index: number) => boolean): number {
  let low = from;
  let step = 1;
  while (low + step < count && fits(low + step)) {
    low += step;
    step *= 2;
  }
  let high = Math.min(low + step, count);
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low;
}

/**
 * Where a word wider than the column is split: between characters, never inside one. It looks at
 * a little of the word at a time, because a pasted one can be tens of thousands long.
 */
function splitWord(text: string, from: number, to: number, fits: (end: number) => boolean): number {
  for (let size = LONGEST_LINE; ; size *= 2) {
    const until = Math.min(to, from + size);
    const ends: number[] = [];
    let at = from;
    for (const cluster of graphemes(text.slice(from, until))) ends.push((at += cluster.length));
    // The last one may go on past the piece that was looked at.
    if (until < to) ends.pop();
    const last = lastFitting(0, ends.length, (index) => fits(ends[index] as number));
    if (until === to || last < ends.length - 1) return ends[last] as number;
  }
}

function breakParagraph(paragraph: string, width: number, measure: Measure): Line[] {
  const pieces = unbreakable(paragraph);
  const lines: Line[] = [];
  let start = 0;
  let next = 0;

  // Each candidate is measured as one string: Arabic joins and kerned pairs do not add up.
  const fits = (end: number) =>
    end <= start ||
    ((end - start <= LONGEST_LINE || measure(paragraph.slice(start, start + LONGEST_LINE)) <= width) &&
      measure(paragraph.slice(start, end)) <= width);

  while (next < pieces.length) {
    const last = lastFitting(next, pieces.length, (index) => fits((pieces[index] as Piece).inkEnd));
    const { end: pieceEnd, inkEnd } = pieces[last] as Piece;
    if (last > next || fits(inkEnd)) {
      lines.push({ start, end: pieceEnd, inkEnd: Math.max(start, inkEnd) });
      start = pieceEnd;
      next = last + 1;
      continue;
    }
    const split = splitWord(paragraph, start, inkEnd, fits);
    const end = split >= inkEnd ? pieceEnd : split;
    lines.push({ start, end, inkEnd: Math.min(end, inkEnd) });
    start = end;
    if (end === pieceEnd) next++;
  }
  return lines;
}

/** Breaks a post into the lines a reader sees. The lines cover the text exactly, without gaps. */
export function breakLines(text: string, width: number, measure: Measure): Line[] {
  return paragraphs(text).flatMap(({ start, end }) => {
    const lines = breakParagraph(text.slice(start, end), width, measure).map((line) => ({
      start: line.start + start,
      end: line.end + start,
      inkEnd: line.inkEnd + start,
    }));
    const last = lines.at(-1) as Line;
    last.end = Math.min(end + 1, text.length);
    return lines;
  });
}
