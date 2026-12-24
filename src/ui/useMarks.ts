import { useEffect, useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';

import { profiles } from '../core/cut.ts';
import { creaseAfter, LINE } from '../paper/layout.ts';
import type { Layout } from '../paper/layout.ts';
import { ring, stroke } from '../paper/pencil.ts';
import { directionAt, lineBefore } from '../post.ts';
import type { Post } from '../post.ts';

export interface Drawing {
  strokes: { check: number; paths: string[] }[];
  /** Height of each note, in the order of the checks. */
  notes: number[];
  /** The margin cannot hold them all, so they are listed below the sheet instead. */
  crowded: boolean;
  /** Where the other screen would fold. */
  other: { x: number; y: number } | null;
}

const NOTHING: Drawing = { strokes: [], notes: [], crowded: false, other: null };
const NOTE_GAP = 12;

interface Refs {
  sheet: RefObject<HTMLElement | null>;
  ink: RefObject<HTMLElement | null>;
  notes: RefObject<HTMLElement | null>;
  more: RefObject<HTMLElement | null>;
}

/** Finds where each range really landed on the sheet and draws the pencil there. */
export function useMarks(post: Post, layout: Layout | null, folded: boolean, refs: Refs): Drawing {
  const [drawing, setDrawing] = useState(NOTHING);
  const [fonts, setFonts] = useState(0);
  const { sheet, ink, notes, more } = refs;

  // A typeface that arrives late changes how tall the notes are.
  useEffect(() => {
    const arrived = () => setFonts((count) => count + 1);
    document.fonts.addEventListener('loadingdone', arrived);
    return () => document.fonts.removeEventListener('loadingdone', arrived);
  }, []);

  useLayoutEffect(() => {
    const paper = sheet.current;
    const node = ink.current?.firstChild;
    if (!paper || !layout || !(node instanceof Text)) return;
    const origin = paper.getBoundingClientRect();
    const boxes = (start: number, end: number) => {
      const range = document.createRange();
      range.setStart(node, Math.min(start, node.length));
      range.setEnd(node, Math.min(end, node.length));
      return joinLines(Array.from(range.getClientRects()), origin);
    };
    const yOf = (line: number) => layout.top + line * LINE * layout.scale;
    const { lines, cut } = post.reading;
    const rtl = getComputedStyle(paper).direction === 'rtl';
    const columnStart = rtl ? layout.width - layout.start : layout.start;
    const columnEnd = rtl ? columnStart - layout.column : columnStart + layout.column;
    const outward = rtl ? -1 : 1;

    const anchors: number[] = [];
    const strokes = post.checks.map((check, index) => {
      const [start, end] = check.range;
      const line = lineBefore(lines, start + 1);
      const seed = index * 31 + start;
      anchors[index] = yOf(line);
      const underline = (from: number, to: number) =>
        boxes(from, to)
          .slice(0, 4)
          .map((box, i) => stroke(box.left - 1, box.bottom - 1, box.right + 1, box.bottom - 1.5, seed + i));
      const bracket = (from: number, to: number) => {
        const x = columnEnd + outward * 12;
        const [y1, y2] = [yOf(from) + 5, yOf(to + 1) - 5];
        return [
          stroke(x - outward * 6, y1, x, y1 + 1, seed),
          stroke(x, y1, x, y2, seed + 1),
          stroke(x - outward * 6, y2, x, y2 - 1, seed + 2),
        ];
      };

      let paths: string[];
      switch (check.kind) {
        case 'opening-cut':
        case 'sentence-cut': {
          anchors[index] = yOf(cut?.line ?? line);
          const link = folded && more.current?.getBoundingClientRect();
          if (link) {
            const pad = 4;
            paths = [ring(link.left - origin.left - (rtl ? pad : 1), link.top - origin.top + 2, link.width + pad + 1, link.height - 4, seed)];
          } else {
            const at = cut?.at ?? start;
            const [box] = boxes(at, Math.min(end, at + 1));
            const x = box ? (directionAt(post.text, at) === 'rtl' ? box.right : box.left) : columnEnd;
            const y = anchors[index] ?? 0;
            paths = [stroke(x + 3, y + 1, x - 3, y + LINE * layout.scale - 1, seed)];
          }
          break;
        }
        case 'wall':
        case 'too-long':
          paths = bracket(line, lineBefore(lines, end));
          break;
        case 'direction-flip': {
          const word = /\S+/u.exec(post.text.slice(start, end));
          paths = word ? underline(start + word.index, start + word.index + word[0].length) : [];
          break;
        }
        default:
          paths = underline(start, end);
      }
      return { check: index, paths };
    });

    const items = Array.from(notes.current?.children ?? [], (note) => (note as HTMLElement).offsetHeight);
    const split = cut ? layout.crease : Infinity;
    const above = anchors.map((y) => y < split);
    const tops: number[] = [];
    const place = (chosen: number[], from: number, to: number): boolean => {
      let free = from;
      let needed = -NOTE_GAP;
      for (const i of chosen) {
        const height = (items[i] ?? 0) + NOTE_GAP;
        tops[i] = Math.max(free, (anchors[i] ?? 0) + 2);
        free = tops[i] + height;
        needed += height;
      }
      let limit = to;
      for (const i of [...chosen].reverse()) {
        tops[i] = Math.min(tops[i] ?? 0, limit - (items[i] ?? 0));
        limit = tops[i] - NOTE_GAP;
      }
      return needed <= to - from;
    };
    const order = anchors.map((_, i) => i).sort((a, b) => (anchors[a] ?? 0) - (anchors[b] ?? 0));
    const end = layout.height - 12;
    const fitsAbove = place(order.filter((i) => above[i]), 22, Math.min(split - 10, end));
    const fitsBelow = place(order.filter((i) => !above[i]), split + 14, end);

    const elsewhere = post.readings[post.screen === 'phone' ? 'desktop' : 'phone'].cut;
    let other: Drawing['other'] = null;
    if (elsewhere) {
      const line = lineBefore(lines, elsewhere.at);
      const y = creaseAfter(line + 1, layout.top, layout.scale);
      const [box] = boxes(Math.max(0, elsewhere.at - 1), elsewhere.at).slice(-1);
      const x = box ? (directionAt(post.text, elsewhere.at - 1) === 'rtl' ? box.left : box.right) : columnEnd;
      if (!cut || line !== profiles[post.screen].lines - 1) other = { x, y };
    }
    // The places come from the rendered page, so they cannot be known during the render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDrawing({ strokes, notes: tops, crowded: !fitsAbove || !fitsBelow, other });
  }, [post, layout, folded, fonts, sheet, ink, notes, more]);

  return post.text ? drawing : NOTHING;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** A range that mixes scripts comes back in fragments; the pencil draws one line under each row. */
function joinLines(rects: DOMRect[], origin: DOMRect): Box[] {
  const rows: Box[] = [];
  for (const rect of rects) {
    if (rect.width < 1) continue;
    const box = {
      left: rect.left - origin.left,
      right: rect.right - origin.left,
      top: rect.top - origin.top,
      bottom: rect.bottom - origin.top,
    };
    const row = rows.find((found) => Math.abs(found.bottom - box.bottom) < rect.height / 2);
    if (!row) rows.push(box);
    else {
      row.left = Math.min(row.left, box.left);
      row.right = Math.max(row.right, box.right);
      row.bottom = Math.max(row.bottom, box.bottom);
    }
  }
  return rows;
}
