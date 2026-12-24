const pieces = [
  'a', 'word', 'state-of-the-art', ' ', ' ', '  ', '\n', '\n\n', '. ', ', ', '…', '—', '3,000', '(ok)',
  'كلمة', 'الطيّة', 'بِسْمِ', 'اللَّهِ', '، ', '؟ ', 'dashboard', '\u200F', '\u200E',
  '👩🏽‍💻', '👨‍👩‍👧‍👦', '🇸🇦', '👏', 'e\u0301', 'n\u0303\u0323', '𝗯𝗼𝗹𝗱', '𝘪𝘵', 'ℝ', '日本語', '#tag', 'https://a.co/b?c=d',
  '\u2067', '\u2069', '\u200D', '\uD83D',
];

/** Reproducible posts of every kind of text, broken pairs of surrogates included. */
export function* randomPosts(count: number, seed = 7): Generator<string> {
  let state = seed;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  for (let i = 0; i < count; i++) {
    const length = Math.floor(next() * 60);
    yield Array.from({ length }, () => pieces[Math.floor(next() * pieces.length)]).join('');
  }
}
