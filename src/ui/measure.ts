import type { Measure } from '../core/lines.ts';

/** The stack the feed's public embed page asks for. The estimate depends on it. */
export const POST_FONT =
  '-apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", "Fira Sans", Ubuntu, "Noto Sans Arabic", "Apple Color Emoji", "Segoe UI Emoji", Arial, sans-serif';
const POST_SIZE = 14;

/** Eight spaces, in pixels because engines disagree on how wide a space is for this purpose. */
export const TAB_STOP = 30;

let context: CanvasRenderingContext2D | null = null;
let leastGap: number | null = null;

function plainWidth(text: string): number {
  if (!context) {
    context = document.createElement('canvas').getContext('2d');
    if (!context) throw new Error('This browser cannot measure text.');
    context.font = `${POST_SIZE}px ${POST_FONT}`;
  }
  return context.measureText(text).width;
}

/**
 * A tab skips a stop that is too close, and browsers disagree on what that is: half a zero, or half
 * a space. So the first tab asks this one, by moving a stop closer until it is skipped.
 */
function findLeastGap(): number {
  const start = plainWidth('a');
  const probe = document.createElement('span');
  probe.style.cssText = `position:absolute;visibility:hidden;font:${POST_SIZE}px ${POST_FONT};white-space:pre`;
  probe.textContent = 'a\t';
  document.body.append(probe);
  let skipped = 0;
  let kept = plainWidth('0');
  while (kept - skipped > 0.02) {
    const gap = (skipped + kept) / 2;
    probe.style.tabSize = `${start + gap}px`;
    if (probe.getBoundingClientRect().width > start + gap + 1) skipped = gap;
    else kept = gap;
  }
  probe.remove();
  return kept;
}

/** Width of a string that starts a line. Apart from the first tab it never touches the page. */
export const measureText: Measure = (text) => {
  if (!text.includes('\t')) return plainWidth(text);
  leastGap ??= findLeastGap();
  let width = 0;
  text.split('\t').forEach((cell, index) => {
    if (index > 0) {
      const gap = TAB_STOP - (width % TAB_STOP);
      width += gap < (leastGap ?? 0) ? gap + TAB_STOP : gap;
    }
    width += plainWidth(cell);
  });
  return width;
};
