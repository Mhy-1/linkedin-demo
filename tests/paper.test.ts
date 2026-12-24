import assert from 'node:assert/strict';
import { test } from 'node:test';

import { angleForHeight, bend, highestFlap, lensFor, paperColour, restAngle, seenHeight } from '../src/paper/geometry.ts';

const widths = [304, 374, 720, 860, 960];
const lengths = [60, 140, 400, 900, 2400];

test('the free edge follows the hand: the angle for a height shows exactly that height', () => {
  for (const width of widths) {
    const lens = lensFor(width);
    for (const length of lengths) {
      const rest = seenHeight(restAngle(length, width), length, lens);
      for (let part = 0; part <= 1; part += 0.1) {
        const height = rest + (length - rest) * part;
        assert.ok(Math.abs(seenHeight(angleForHeight(height, length, lens), length, lens) - height) < 0.5);
      }
    }
  }
});

test('more hidden text leans further back, and always stays in view', () => {
  for (const width of widths) {
    let angle = 0;
    let height = 0;
    for (const length of lengths) {
      const rest = restAngle(length, width);
      const seen = seenHeight(rest, length, lensFor(width));
      assert.ok(rest > angle && seen > height);
      assert.ok(seen <= highestFlap(width) + 0.5);
      [angle, height] = [rest, seen];
    }
  }
});

test('a flat sheet has no bend and is white all over', () => {
  const { down, back } = bend(0);
  assert.deepEqual([down, back], [0, 0]);
  assert.deepEqual(paperColour(0), [255, 255, 255]);
  assert.deepEqual(paperColour(0, 1), [255, 255, 255]);
});

test('paper turning away from the lamp only gets darker, and bluer', () => {
  let last = paperColour(0);
  for (let angle = 0.1; angle < 1.7; angle += 0.1) {
    const colour = paperColour(angle, 0.5);
    assert.ok(colour[0] < last[0] && colour[2] - colour[0] >= last[2] - last[0] - 1);
    last = colour;
  }
});
