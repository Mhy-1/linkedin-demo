import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';
import { build } from 'vite';

import { profiles } from '../../src/core/cut.ts';
import { posts } from './posts.ts';

/** The two widths the page uses must match. The others show how far the rules can be trusted. */
const real = Object.values(profiles).map(({ width }) => width);
const others = Array.from({ length: 24 }, (_, index) => 240 + index * 12.7);

let core = '';
test.beforeAll(async () => {
  const entry = fileURLToPath(new URL('./core.ts', import.meta.url));
  const [bundle] = (await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, minify: false, lib: { entry, formats: ['iife'], name: 'fold' } },
  })) as { output: { code: string }[] }[];
  core = bundle?.output[0]?.code ?? '';
});

test('the engine breaks lines where this browser does', async ({ page, browserName }) => {
  await page.goto('about:blank');
  await page.addScriptTag({ content: core });

  const compare = (widths: number[]) =>
    page.evaluate(
      ({ widths, posts }) => {
        const { breakLines, measureText, POST_FONT, TAB_STOP } = window.foldCore;
        const result = { lines: 0, different: 0, examples: [] as string[] };
        for (const width of widths) {
          for (const text of posts) {
            const box = document.createElement('div');
            box.dir = 'auto';
            box.style.cssText = `width:${width}px;font:14px/21px ${POST_FONT};white-space:pre-wrap;tab-size:${TAB_STOP}px;overflow-wrap:break-word;unicode-bidi:plaintext`;
            box.textContent = text;
            document.body.replaceChildren(box);
            const top = box.getBoundingClientRect().top;
            const node = box.firstChild as Text;

            const starts = new Map<number, number>();
            for (const { index: at, segment } of new Intl.Segmenter().segment(text)) {
              if (!segment.trim()) continue;
              const range = document.createRange();
              range.setStart(node, at);
              range.setEnd(node, at + segment.length);
              const rect = Array.from(range.getClientRects()).find(({ width }) => width > 0);
              if (!rect) continue;
              const line = Math.floor(((rect.top + rect.bottom) / 2 - top) / 21);
              if (!starts.has(line)) starts.set(line, at);
            }
            const lines = breakLines(text, width, measureText);
            result.lines += lines.length;
            for (const [index, at] of starts) {
              const line = lines[index];
              const first = line ? line.start + text.slice(line.start, line.end).search(/\S/) : -1;
              if (first === at) continue;
              result.different++;
              result.examples.push(`${width}px: "${text.slice(at, at + 16)}" starts line ${index + 1}`);
              break;
            }
          }
        }
        return result;
      },
      { widths, posts },
    );

  const exact = await compare(real);
  const wide = await compare(others);
  const report = `${browserName}: ${exact.different} of ${exact.lines} lines differ at the two real widths, ${wide.different} of ${wide.lines} at ${others.length} others`;
  test.info().annotations.push({ type: 'lines', description: report });
  console.log(report, wide.examples.slice(0, 3));
  // Zero on the machine this was written on. The margin is for the fonts of other systems.
  expect(exact.different / exact.lines, exact.examples.join('\n')).toBeLessThan(0.04);
  expect(wide.different / wide.lines, wide.examples.join('\n')).toBeLessThan(0.04);
});

test('tabs stop where this browser stops them', async ({ page, browserName }) => {
  await page.goto('about:blank');
  await page.addScriptTag({ content: core });

  const wrong = await page.evaluate((width) => {
    const { breakLines, measureText, POST_FONT, TAB_STOP } = window.foldCore;
    let state = 7;
    const pick = (count: number) => (state = (state * 48271) % 2147483647) % count;
    // Cells of every width, so that many end just before a stop.
    const print = 'Orders 1,204 il WWW returned this week وصل الطلب إلى المدينة on its way to the desk 38';
    const cell = () => print.slice(pick(60)).slice(0, 1 + pick(12)).trim() || 'x';
    const examples: string[] = [];
    const box = document.createElement('div');
    box.style.cssText = `width:${width}px;font:14px/21px ${POST_FONT};white-space:pre-wrap;tab-size:${TAB_STOP}px;overflow-wrap:break-word;unicode-bidi:plaintext`;
    document.body.append(box);
    for (let row = 0; row < 2000; row++) {
      const text = Array.from({ length: 2 + pick(7) }, cell).join('\t');
      box.textContent = text;
      if (Math.round(box.offsetHeight / 21) !== breakLines(text, width, measureText).length) examples.push(text);
    }
    return examples;
  }, real[0] ?? 356);

  console.log(`${browserName}: ${wrong.length} of 2,000 rows of a table wrap differently`);
  expect(wrong.length, wrong.slice(0, 5).join('\n')).toBeLessThanOrEqual(browserName === 'firefox' ? 20 : 0);
});
