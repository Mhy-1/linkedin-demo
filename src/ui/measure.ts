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
 * A tab skips a stop that is too close: closer than half a zero, says CSS, but Chromium takes half
 * a space. So the first tab asks the browser, by setting one whose stop lies between the two.
 */
function findLeastGap(): number {
  const [near, far] = [plainWidth(' ') / 2, plainWidth('0') / 2].sort((a, b) => a - b) as [number, number];
  const stop = plainWidth('a') + (near + far) / 2;
  const probe = document.createElement('span');
  probe.style.cssText = `position:absolute;visibility:hidden;font:${POST_SIZE}px ${POST_FONT};white-space:pre;tab-size:${stop}px`;
  probe.textContent = 'a\t';
  document.body.append(probe);
  const skips = probe.getBoundingClientRect().width > stop + 1;
  probe.remove();
  return skips ? far : near;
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
