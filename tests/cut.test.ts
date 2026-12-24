import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findCut, split } from '../src/core/cut.ts';
import { countWords, excerpt, graphemes } from '../src/core/graphemes.ts';
import { breakLines } from '../src/core/lines.ts';
import type { Measure } from '../src/core/lines.ts';
import { randomPosts } from './random.ts';

/** Every character is one unit wide, so a width of 20 is twenty characters. */
const measure: Measure = (text) => graphemes(text).length;
const profile = { lines: 3, width: 20 };
const more = '…more';

const linesOf = (text: string) => breakLines(text, profile.width, measure);
const cutOf = (text: string) => findCut(text, linesOf(text), profile, more, measure);
const shownLines = (text: string) => linesOf(text).map((line) => text.slice(line.start, line.inkEnd));

test('the lines cover any post exactly, without gaps or overlaps', () => {
  for (const text of randomPosts(3000)) {
    let at = 0;
    for (const line of linesOf(text)) {
      assert.equal(line.start, at);
      assert.ok(line.inkEnd >= line.start && line.inkEnd <= line.end);
      at = line.end;
    }
    assert.equal(at, text.length);
  }
});

test('no line is wider than the column, unless one character alone is', () => {
  for (const text of randomPosts(2000)) {
    for (const line of linesOf(text)) assert.ok(measure(text.slice(line.start, line.inkEnd)) <= profile.width);
  }
});

test('the visible part and the hidden part together are the post, character for character', () => {
  let folded = 0;
  for (const text of randomPosts(3000)) {
    const cut = cutOf(text);
    const { visible, hidden } = split(text, cut);
    assert.equal(visible + hidden, text);
    if (cut) {
      folded++;
      assert.notEqual(hidden.trim(), '');
    } else assert.equal(hidden, '');
  }
  assert.ok(folded > 500, 'the random posts must fold often enough to mean something');
});

test('the cut never falls inside a character', () => {
  for (const text of randomPosts(3000)) {
    const cut = cutOf(text);
    if (!cut) continue;
    const boundaries = new Set([0]);
    let at = 0;
    for (const cluster of graphemes(text)) boundaries.add((at += cluster.length));
    assert.ok(boundaries.has(cut.at), JSON.stringify(text));
  }
});

test('the cut is never earlier than the screen needs: one more character would not fit', () => {
  for (const text of randomPosts(3000)) {
    const cut = cutOf(text);
    if (!cut) continue;
    const last = linesOf(text)[cut.line];
    assert.ok(last);
    assert.ok(cut.at >= last.start, 'every line above the last one is shown whole');
    if (cut.at >= last.inkEnd) continue;
    const [next = ''] = graphemes(text.slice(cut.at, last.inkEnd));
    const longer = text.slice(last.start, cut.at + next.length);
    assert.ok(measure(longer.trimEnd() + more) > profile.width, JSON.stringify(text));
  }
});

test('a post that fits is not folded', () => {
  assert.equal(cutOf(''), null);
  assert.equal(cutOf('Short.'), null);
  assert.equal(cutOf('one\ntwo\nthree'), null);
});

test('nothing but blank lines below the third line does not fold the sheet', () => {
  assert.equal(cutOf('one\ntwo\nthree\n\n  \n'), null);
});

test('a blank line spends one of the three lines', () => {
  const text = 'one\n\ntwo\nthree';
  assert.deepEqual(cutOf(text), { at: text.indexOf('three'), line: 2 });
});

test('the link takes its room from the end of a full last line', () => {
  const text = 'one\ntwo\naaaa bbbb cccc dddd\nfour';
  assert.equal(split(text, cutOf(text)).visible, 'one\ntwo\naaaa bbbb cccc ');
  const short = 'one\ntwo\naaaa\nfour';
  assert.equal(split(short, cutOf(short)).hidden, 'four');
});

test('a word is moved whole to the next line, and split only when no line can hold it', () => {
  assert.deepEqual(shownLines('aaaa aaaa aaaa aaaaaaaa'), ['aaaa aaaa aaaa', 'aaaaaaaa']);
  assert.deepEqual(shownLines('a'.repeat(45)), ['a'.repeat(20), 'a'.repeat(20), 'aaaaa']);
});

test('spaces at the end of a line hang outside the column', () => {
  assert.deepEqual(shownLines(`${'a'.repeat(20)}      bbb`), ['a'.repeat(20), 'bbb']);
});

test('lines break after a hyphen, not before a number or a closing mark', () => {
  assert.deepEqual(shownLines('aaaaaaaa well-known'), ['aaaaaaaa well-known']);
  assert.deepEqual(shownLines('aaaaaaaaaaaa well-known'), ['aaaaaaaaaaaa well-', 'known']);
  assert.deepEqual(shownLines('aaaaaaaaaaaaaaa at -500'), ['aaaaaaaaaaaaaaa at', '-500']);
  assert.deepEqual(shownLines('aaaaaaaaaaaaa (aaaaa).'), ['aaaaaaaaaaaaa', '(aaaaa).']);
});

test('a word that the cut splits counts as hidden', () => {
  assert.deepEqual(countWords('one two three', 5), { shown: 1, hidden: 2 });
  assert.deepEqual(countWords('كلمة أولى ثم ثانية', 9), { shown: 2, hidden: 2 });
  assert.deepEqual(countWords('one two'), { shown: 2, hidden: 0 });
});

test('a number is a word, also in Safari, which does not say so', (t) => {
  const { segment } = Intl.Segmenter.prototype;
  t.mock.method(Intl.Segmenter.prototype, 'segment', function (this: Intl.Segmenter, text: string) {
    return Array.from(segment.call(this, text), (part) => ({ ...part, isWordLike: part.isWordLike && !/\p{N}/u.test(part.segment) }));
  });
  assert.deepEqual(countWords('Before: 38 of 100. After, in v2: 61%'), { shown: 8, hidden: 0 });
  assert.deepEqual(countWords('قبل ٣٨ من ١٠٠'), { shown: 4, hidden: 0 });
});

test('an excerpt stays on one line and never cuts a character', () => {
  assert.equal(excerpt('\n  Short line\nNext', 30), 'Short line');
  assert.equal(excerpt('👩🏽‍💻👩🏽‍💻👩🏽‍💻', 2), '👩🏽‍💻👩🏽‍💻…');
});

test('the work for one long unbroken string grows with its length, not with its square', () => {
  const work = (length: number) => {
    let measured = 0;
    const lines = breakLines('abcdefghij'.repeat(length / 10), 20, (text) => {
      measured += text.length;
      return text.length;
    });
    assert.equal(lines.length, length / 20);
    return measured;
  };
  assert.ok(work(40_000) < work(4_000) * 11);
});

test('a long string is split where a short one would be, also through emoji and diacritics', () => {
  const cluster = '👨‍👩‍👧‍👦e\u0301👩🏽‍💻اللَّهِx';
  const long = cluster.repeat(400);
  const lines = breakLines(long, 7, measure);
  assert.equal(lines.map((line) => long.slice(line.start, line.end)).join(''), long);
  const boundaries = new Set<number>([0]);
  let at = 0;
  for (const found of graphemes(long)) boundaries.add((at += found.length));
  for (const line of lines) assert.ok(boundaries.has(line.end) && measure(long.slice(line.start, line.inkEnd)) <= 7);
});
