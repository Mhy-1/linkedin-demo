import assert from 'node:assert/strict';
import { test } from 'node:test';

import { freshDesk, mergeTexts, parseDesk } from '../src/drafts.ts';

const known = { own: 'mine', buried: 'a', borrowed: 'b', mixed: 'c' };

test('another tab changes only the sheets that this one has not touched', () => {
  const mine = { ...known, own: 'mine, longer' };
  assert.deepEqual(mergeTexts(mine, known, { own: 'theirs', buried: 'theirs' }), { ...mine, buried: 'theirs' });
});

test('nothing new gives back the same object, so the page does not draw again', () => {
  assert.equal(mergeTexts(known, known, { ...known }), known);
});

test('emptied or damaged storage never empties a sheet', () => {
  assert.equal(mergeTexts(known, known, {}), known);
  for (const stored of [null, '', '{', '7', 'null', '[]', '{"texts":{"own":5}}', '{"sheet":"x","screen":"y"}'])
    assert.deepEqual(parseDesk(stored, 'buried'), freshDesk('buried'));
});

test('what makes sense in damaged storage is kept', () => {
  const desk = parseDesk('{"sheet":"own","screen":"tv","texts":{"own":"Kept.","buried":7}}', 'mixed');
  assert.deepEqual([desk.sheet, desk.screen, desk.texts.own], ['own', 'phone', 'Kept.']);
  assert.equal(desk.texts.buried, freshDesk('mixed').texts.buried);
});
