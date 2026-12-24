import { expect, test, type Page } from '@playwright/test';

const stage = (page: Page) => page.locator('.stage');
const field = (page: Page) => page.getByRole('textbox', { name: 'Your post' });
const news = (page: Page) => page.locator('.news');
const folded = (page: Page) => expect(stage(page)).toHaveAttribute('data-fold', 'folded');
const flat = (page: Page) => expect(stage(page)).toHaveAttribute('data-fold', 'flat');
const FIVE_LINES = 'One.\nTwo.\nThree.\nFour is hidden.\nFive too.';

async function write(page: Page, text: string) {
  await page.getByLabel('Write your own').check();
  await field(page).fill(text);
  await page.getByRole('heading', { level: 1 }).click();
}

const typeAt = async (page: Page, at: number, text: string) => {
  await field(page).evaluate((element: HTMLTextAreaElement, offset) => {
    element.focus();
    element.setSelectionRange(offset, offset);
  }, at);
  await page.keyboard.type(text);
};

test('a click folds the sheet for good after writing below the crease', async ({ page }) => {
  await page.goto('/');
  await write(page, FIVE_LINES);
  await typeAt(page, FIVE_LINES.length, ' Six.');
  await flat(page);
  await page.getByRole('button', { name: 'Fold it again' }).click();
  await folded(page);
  await page.waitForTimeout(300);
  await folded(page);
});

test('Enter and Space work on the tab right after it was dragged', async ({ page }) => {
  await page.goto('/');
  await folded(page);
  const box = await page.locator('.tab').boundingBox();
  if (!box) throw new Error('The tab is not on the page.');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 60);
  await page.mouse.move(x, y + 90);
  await page.mouse.up();
  await folded(page);
  await page.locator('.handle').focus();
  await page.keyboard.press('Enter');
  await flat(page);
  await page.keyboard.press('Space');
  await folded(page);
});

test('two tabs never undo each other', async ({ page, context }) => {
  await page.goto('/');
  await write(page, 'Old draft.');
  await page.waitForTimeout(400);
  const second = await context.newPage();
  await second.goto('/');
  await expect(field(second)).toHaveValue('Old draft.');

  await write(page, 'New draft, written in the first tab.');
  await expect(field(second)).toHaveValue('New draft, written in the first tab.');
  await second.getByLabel('Buried point').check();
  await field(second).fill('Changed in the second tab.');
  await second.waitForTimeout(400);
  await expect(field(page), 'each tab keeps the sheet it was on').toHaveValue('New draft, written in the first tab.');

  await page.reload();
  await page.getByLabel('Write your own').check();
  await expect(field(page)).toHaveValue('New draft, written in the first tab.');
  await page.getByLabel('Buried point').check();
  await expect(field(page)).toHaveValue('Changed in the second tab.');
});

test('the last key is kept when the page is left at once', async ({ page }) => {
  await page.goto('/');
  await write(page, 'A draft');
  await page.waitForTimeout(400);
  await typeAt(page, 7, ' and its end');
  await page.reload();
  await expect(field(page)).toHaveValue('A draft and its end');
});

test('a fix can be undone after more typing, and after another fix', async ({ page }) => {
  const text = '𝗠𝗼𝘀𝘁 people.\nOnboarding ليس صفحة ترحيب للعميل الجديد';
  await page.goto('/');
  await write(page, text);
  await page.getByRole('button', { name: 'Use real letters' }).click();
  await typeAt(page, 0, 'Yes. ');
  await page.getByRole('button', { name: 'Add an invisible mark' }).click();
  await expect(field(page)).toHaveValue('Yes. Most people.\n\u200FOnboarding ليس صفحة ترحيب للعميل الجديد');
  await news(page).getByRole('button', { name: 'Undo' }).click();
  await expect(field(page)).toHaveValue('Yes. Most people.\nOnboarding ليس صفحة ترحيب للعميل الجديد');
  await news(page).getByRole('button', { name: 'Undo' }).click();
  await expect(field(page)).toHaveValue(`Yes. ${text}`);
  await expect(news(page).getByRole('button')).toHaveCount(0);
});

test('undo is no longer offered once the fixed words themselves were edited', async ({ page }) => {
  await page.goto('/');
  await write(page, '𝗠𝗼𝘀𝘁 people.');
  await page.getByRole('button', { name: 'Use real letters' }).click();
  await typeAt(page, 2, 'x');
  await expect(field(page)).toHaveValue('Moxst people.');
  await expect(news(page).getByRole('button')).toHaveCount(0);
});

test('a pasted table shows every row once', async ({ page }) => {
  await page.goto('/');
  const cells = ['City', 'Riyadh', 'Orders', '1,204', 'x', 'Returned this week', 'مدينة', '—', 'On its way to the desk'];
  const table = Array.from({ length: 40 }, (_, row) =>
    Array.from({ length: 3 + (row % 5) }, (_, column) => cells[(row * 5 + column * (1 + (row % 3))) % cells.length]).join('\t'),
  );
  await write(page, table.join('\n'));
  await folded(page);
  const rows = await stage(page).evaluate((element) => {
    const style = (name: string) => Number.parseFloat(element.style.getPropertyValue(name));
    const ink = element.querySelector<HTMLElement>('.front > .ink');
    return {
      drawn: Math.round((ink?.offsetHeight ?? 0) / 21),
      expected: Math.round((style('--height') - style('--top') - 54) / 21 / style('--scale')),
    };
  });
  const { build } = await import('vite');
  const [bundle] = (await build({ configFile: false, logLevel: 'error', build: { write: false, minify: false, lib: { entry: 'tests/e2e/core.ts', formats: ['iife'], name: 'fold' } } })) as { output: { code: string }[] }[];
  await page.addScriptTag({ content: bundle?.output[0]?.code ?? '' });
  console.log('TABLE', JSON.stringify(rows), JSON.stringify(await page.evaluate((lines) => {
    const { breakLines, measureText, POST_FONT, TAB_STOP } = window.foldCore;
    const css = `font:14px/21px ${POST_FONT};tab-size:${TAB_STOP}px;unicode-bidi:plaintext;`;
    const wide = (text: string) => { const s = document.createElement('span'); s.style.cssText = `position:absolute;visibility:hidden;white-space:pre;${css}`; s.textContent = text; document.body.append(s); const w = s.getBoundingClientRect().width; s.remove(); return w; };
    return lines.flatMap((text) => { const box = document.createElement('div'); box.dir = 'auto'; box.style.cssText = `position:absolute;width:356px;white-space:pre-wrap;overflow-wrap:break-word;${css}`; box.textContent = text; document.body.append(box); const drawn = box.offsetHeight / 21; box.remove(); const engine = breakLines(text, 356, measureText);
      return drawn === engine.length ? [] : [{ text, drawn, engine: engine.map((l) => [text.slice(l.start, l.end), measureText(text.slice(l.start, l.end)), wide(text.slice(l.start, l.end))]), cells: text.split('\t').map((c) => [c, measureText(c), wide(c)]) }]; });
  }, table)));
  expect(rows.expected).toBe(rows.drawn);
});

test('every note can be read and used, however many there are', async ({ page }) => {
  await page.goto('/');
  await write(
    page,
    '𝗠𝗼𝘀𝘁 ليس صفحة ترحيب للعميل\n𝗠𝗼𝘀𝘁 ليس صفحة ترحيب للعميل\n#one #two www.example.com 𝗠𝗼𝘀𝘁\nFour.\nFive.',
  );
  await folded(page);
  const fixes = page.getByRole('button', { name: /Use real letters|Add an invisible mark/ });
  await expect(fixes).toHaveCount(5);
  for (let left = 5; left > 0; left--) {
    await fixes.first().click({ timeout: 3000 });
    await expect(fixes).toHaveCount(left - 1);
  }
  await expect(field(page)).toHaveValue(/^\u200FMost /);
});

test('fifty thousand letters without a space do not stall the page', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Write your own').check();
  const long = 'abcdefghij'.repeat(5000);
  const type = (text: string) =>
    field(page).evaluate((element: HTMLTextAreaElement, value) => {
      element.focus();
      const start = performance.now();
      document.execCommand('insertText', false, value);
      return performance.now() - start;
    }, text);
  const pasted = await type(long);
  const typed = await type('k');
  console.log(`paste ${Math.round(pasted)} ms, one more key ${Math.round(typed)} ms`);
  // It took 3 to 4 seconds a key when every line looked at the whole string again.
  expect(pasted).toBeLessThan(2500);
  expect(typed).toBeLessThan(1500);
  await page.waitForTimeout(400);
  const start = Date.now();
  await page.reload();
  await folded(page);
  expect(Date.now() - start).toBeLessThan(6000);
});
