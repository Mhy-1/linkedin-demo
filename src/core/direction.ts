export type Direction = 'ltr' | 'rtl';

export const RLM = '\u200F';
export const LRM = '\u200E';
const ALM = '\u061C';

const RTL_LETTER =
  /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

function strength(char: string): Direction | null {
  if (char === RLM || char === ALM) return 'rtl';
  if (char === LRM) return 'ltr';
  if (!LETTER.test(char)) return null;
  return RTL_LETTER.test(char) ? 'rtl' : 'ltr';
}

/**
 * The direction a paragraph takes from its first strong character (rules P2 and P3 of the
 * Unicode Bidirectional Algorithm). Text inside isolates does not count. Null when nothing decides.
 */
export function firstStrong(paragraph: string): Direction | null {
  let depth = 0;
  for (const char of paragraph) {
    if (char >= '\u2066' && char <= '\u2068') depth++;
    else if (char === '\u2069') depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      const direction = strength(char);
      if (direction) return direction;
    }
  }
  return null;
}

/** The direction most words of a paragraph are written in, or null on a tie. */
export function mostWords(paragraph: string): Direction | null {
  let balance = 0;
  for (const word of paragraph.split(/\s+/u)) {
    const letter = Array.from(word).find((char) => LETTER.test(char));
    if (letter) balance += RTL_LETTER.test(letter) ? 1 : -1;
  }
  return balance > 0 ? 'rtl' : balance < 0 ? 'ltr' : null;
}

export interface Paragraph {
  start: number;
  /** Without the line break that ends it. */
  end: number;
}

/** Every line the writer typed, blank ones included. */
export function paragraphs(text: string): Paragraph[] {
  const found: Paragraph[] = [];
  let start = 0;
  for (;;) {
    const end = text.indexOf('\n', start);
    if (end === -1) return [...found, { start, end: text.length }];
    found.push({ start, end });
    start = end + 1;
  }
}

export interface Mark {
  at: number;
  /** Counted from 1, the way a writer counts lines. */
  line: number;
}

/** Direction marks nobody can see on the page. */
export function invisibleMarks(text: string): Mark[] {
  const marks: Mark[] = [];
  let line = 1;
  for (let at = 0; at < text.length; at++) {
    const char = text[at];
    if (char === '\n') line++;
    else if (char === RLM || char === LRM || char === ALM) marks.push({ at, line });
  }
  return marks;
}
