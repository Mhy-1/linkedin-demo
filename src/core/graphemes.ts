const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const words = new Intl.Segmenter(undefined, { granularity: 'word' });
/** Asked for here, because the browsers disagree: in Safari neither "38" nor "v2" is `isWordLike`. */
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/** What a person would call one character: an emoji with its skin tone, a letter with its diacritics. */
export function graphemes(text: string): string[] {
  return Array.from(characters.segment(text), (part) => part.segment);
}

export function countCharacters(text: string): number {
  return Array.from(characters.segment(text)).length;
}

/** Offset of the first character after `limit` characters, or the end of the text. */
export function offsetAfter(text: string, limit: number): number {
  let count = 0;
  for (const part of characters.segment(text)) if (count++ === limit) return part.index;
  return text.length;
}

/** The first characters of a text on one line, with an ellipsis when there is more. */
export function excerpt(text: string, limit: number): string {
  const line = text.trimStart().split('\n', 1)[0] ?? '';
  const end = offsetAfter(line, limit);
  return end < line.length ? `${line.slice(0, end).trimEnd()}…` : line;
}

/** Words that lie wholly before `at`, and all the others. A word split by the cut counts as hidden. */
export function countWords(text: string, at = text.length): { shown: number; hidden: number } {
  let shown = 0;
  let hidden = 0;
  for (const part of words.segment(text)) {
    if (!LETTER_OR_DIGIT.test(part.segment)) continue;
    if (part.index + part.segment.length <= at) shown++;
    else hidden++;
  }
  return { shown, hidden };
}
