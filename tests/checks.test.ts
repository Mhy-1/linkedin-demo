import assert from 'node:assert/strict';
import { test } from 'node:test';

import { runChecks } from '../src/core/checks.ts';
import type { CheckKind } from '../src/core/checks.ts';
import { findCut } from '../src/core/cut.ts';
import { firstStrong, invisibleMarks, LRM, mostWords, RLM } from '../src/core/direction.ts';
import { graphemes } from '../src/core/graphemes.ts';
import { fakedRuns } from '../src/core/letters.ts';
import { breakLines } from '../src/core/lines.ts';
import { applyPatch, carry, carryThrough, invert } from '../src/core/patch.ts';
import { randomPosts } from './random.ts';

const measure = (text: string) => graphemes(text).length;
const check = (text: string, width = 40) => {
  const lines = breakLines(text, width, measure);
  return runChecks(text, lines, findCut(text, lines, { lines: 3, width }, '…more', measure));
};
const find = <K extends CheckKind>(text: string, kind: K) =>
  check(text).find((found): found is Extract<typeof found, { kind: K }> => found.kind === kind);
const words = (count: number) => Array.from({ length: count }, () => 'word').join(' ');

test('a short clean post has nothing to mark', () => {
  assert.deepEqual(check('We shipped it.\n\nIt works.'), []);
});

test('an opening that runs past the cut is marked from the cut to its end', () => {
  const text = `${words(40)}.\n\nThen the rest.`;
  const found = find(text, 'opening-cut');
  assert.ok(found);
  assert.equal(text.slice(...found.range).length, found.hiddenCharacters);
  assert.equal(found.range[1], text.indexOf('.') + 1);
});

test('a cut inside a later sentence is marked, a cut between two sentences is not', () => {
  const inside = `We shipped it.\n\n${words(20)}.\n\nEnd.`;
  const found = find(inside, 'sentence-cut');
  assert.ok(found);
  assert.equal(inside.slice(...found.range), `${words(20)}.`);
  assert.equal(find('One.\n\nTwo.\n\nThree.', 'sentence-cut'), undefined);
});

test('one cut never earns two marks', () => {
  for (const text of randomPosts(2000)) {
    const kinds = check(text).map(({ kind }) => kind);
    assert.ok(!(kinds.includes('opening-cut') && kinds.includes('sentence-cut')));
  }
});

test('links and hashtags are marked only when they start above the cut', () => {
  const above = `See https://example.com/#team now\n#launch #ux\n\n${words(12)}`;
  assert.equal(find(above, 'link-shown')?.count, 1);
  assert.equal(find(above, 'hashtags-shown')?.count, 2);
  const below = `One.\nTwo.\nThree.\nhttps://example.com #launch`;
  assert.equal(find(below, 'link-shown'), undefined);
  assert.equal(find(below, 'hashtags-shown'), undefined);
  assert.equal(find('https://example.com #launch', 'link-shown'), undefined, 'nothing is folded away');
});

test('faked letters are turned back without touching anything else', () => {
  const text = 'Why 𝗠𝗼𝘀𝘁 𝗽𝗲𝗼𝗽𝗹𝗲 stop 👩🏽‍💻, x ∈ ℝ, اللَّهِ ①';
  const found = find(text, 'faked-letters');
  assert.ok(found);
  assert.equal(found.count, 10);
  assert.equal(applyPatch(text, found.fix), 'Why Most people stop 👩🏽‍💻, x ∈ ℝ, اللَّهِ ①');
});

test('letters that Unicode keeps outside the mathematical block are turned back too', () => {
  const [italic] = fakedRuns('𝑡ℎ𝑒 𝑒𝑛𝑑');
  assert.equal(italic?.insert, 'the end');
  assert.deepEqual(fakedRuns('Planck’s ℎ and the reals ℝ'), []);
  assert.deepEqual(fakedRuns('let 𝑥 be a number'), [], 'one symbol alone is notation');
});

test('a line that starts in the other language is offered the mark for the direction it reads in', () => {
  const arabic = 'Onboarding ليس صفحة ترحيب للعميل';
  const found = find(arabic, 'direction-flip');
  assert.ok(found);
  assert.equal(found.starts, 'ltr');
  const fixed = applyPatch(arabic, found.fix);
  assert.equal(fixed, RLM + arabic);
  assert.equal(firstStrong(fixed), 'rtl');
  assert.equal(find(fixed, 'direction-flip'), undefined);

  const english = 'مرحبا is the first word you learn here';
  assert.equal(applyPatch(english, find(english, 'direction-flip')?.fix ?? []), LRM + english);
  assert.equal(find('الـ dashboard جاهز', 'direction-flip'), undefined);
});

test('direction comes from the first strong letter, past numbers, emoji and isolates', () => {
  assert.equal(firstStrong('👏 2026: مرحبا hello'), 'rtl');
  assert.equal(firstStrong('\u2068hello\u2069 مرحبا'), 'rtl');
  assert.equal(firstStrong('123 …'), null);
  assert.equal(mostWords('hello مرحبا'), null);
});

test('a paragraph of eight lines without a break is a wall', () => {
  assert.equal(find(words(64), 'wall')?.lines, 8);
  assert.equal(find(words(56), 'wall'), undefined);
  assert.equal(find(`${words(40)}\n\n${words(40)}`, 'wall'), undefined);
});

test('length is counted in characters as people count them', () => {
  assert.equal(find('👨‍👩‍👧‍👦'.repeat(3000), 'too-long'), undefined);
  const long = `${'👨‍👩‍👧‍👦'.repeat(3000)}end`;
  const found = find(long, 'too-long');
  assert.equal(found?.over, 3);
  assert.equal(long.slice(...(found?.range ?? [])), 'end');
});

test('applying a fix and then removing it gives back the original', () => {
  let fixes = 0;
  for (const text of randomPosts(3000)) {
    for (const found of check(text)) {
      assert.ok(found.range[0] >= 0 && found.range[0] <= found.range[1] && found.range[1] <= text.length);
      if (!('fix' in found)) continue;
      fixes++;
      const fixed = applyPatch(text, found.fix);
      assert.notEqual(fixed, text);
      assert.equal(applyPatch(fixed, invert(found.fix)), text);
    }
  }
  assert.ok(fixes > 500);
});

test('a fix made for an older text is refused', () => {
  const found = find('Why 𝗠𝗼𝘀𝘁 people stop', 'faked-letters');
  assert.throws(() => applyPatch('Why most people stop', found?.fix ?? []), RangeError);
});

test('invisible marks are found with the line they stand on', () => {
  assert.deepEqual(invisibleMarks(`one\n${RLM}اثنان`), [{ at: 4, line: 2 }]);
});

test('the way back from a fix survives any edit around the fixed words', () => {
  const fixed = 'Most people stop. MMost do.';
  const back = [{ at: 0, remove: 'Most', insert: '𝗠𝗼𝘀𝘁' }, { at: 19, remove: 'Most', insert: '𝗠𝗼𝘀𝘁' }];
  const undoAfter = (text: string) => {
    const carried = carry(back, fixed, text);
    return carried && applyPatch(text, carried);
  };
  assert.equal(undoAfter(`Yes. ${fixed}`), 'Yes. 𝗠𝗼𝘀𝘁 people stop. M𝗠𝗼𝘀𝘁 do.');
  assert.equal(undoAfter(`${fixed}!`), '𝗠𝗼𝘀𝘁 people stop. M𝗠𝗼𝘀𝘁 do.!');
  assert.equal(undoAfter('Most readers stop. MMost do.'), '𝗠𝗼𝘀𝘁 readers stop. M𝗠𝗼𝘀𝘁 do.');
  assert.equal(undoAfter(`M${fixed}`), 'M𝗠𝗼𝘀𝘁 people stop. M𝗠𝗼𝘀𝘁 do.', 'the same letter typed next to it');
  assert.equal(undoAfter('Moxst people stop. MMost do.'), null, 'the fixed words were edited');
  assert.equal(undoAfter(''), null);

  const twice = [{ at: 0, remove: 'Most', insert: '𝗠𝗼𝘀𝘁' }, { at: 12, remove: 'Most', insert: '𝗠𝗼𝘀𝘁' }];
  assert.equal(carry(twice, 'Most people Most people', 'Most people'), null, 'one of two equal words was deleted');
});

test('fixes taken back in reverse order give the first text again, whatever was typed between', () => {
  let undone = 0;
  for (const text of randomPosts(2500)) {
    const [first] = check(text).filter((found) => 'fix' in found);
    if (!first || !('fix' in first)) continue;
    const one = applyPatch(text, first.fix);
    const begun = `So: ${one}`;
    const typed = `${begun} end`;
    const wayBack = carry(carry(invert(first.fix), one, begun) ?? [], begun, typed);
    assert.ok(wayBack);

    const second = check(typed).find((found) => 'fix' in found);
    const [two, carried] =
      second && 'fix' in second
        ? [applyPatch(typed, second.fix), carryThrough(wayBack, typed, second.fix)]
        : [typed, wayBack];
    if (!carried) continue;
    const backToTyped = second && 'fix' in second ? invert(second.fix) : [];
    const again = carryThrough(carried, two, backToTyped);
    assert.ok(again);
    assert.equal(applyPatch(applyPatch(two, backToTyped), again), `So: ${text} end`);
    undone++;
  }
  assert.ok(undone > 300, String(undone));
});
