import { test as base, expect, type Page } from '@playwright/test';

/** Every page in these tests must finish without an error or a warning in its console. */
const test = base.extend({
  page: async ({ page }, use) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      // On a busy machine a font can come into use later than WebKit expects. That says nothing about the page.
      if (message.text().includes('was preloaded using link preload but not used')) return;
      if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
    });
    page.on('pageerror', (error) => problems.push(error.message));
    await use(page);
    expect(problems).toEqual([]);
  },
});

const stage = (page: Page) => page.locator('.stage');
const field = (page: Page) => page.getByRole('textbox', { name: 'Your post' });
const headline = (page: Page) => page.getByRole('heading', { level: 1 });
const news = (page: Page) => page.locator('.news');
const folded = (page: Page) => expect(stage(page)).toHaveAttribute('data-fold', 'folded');
const flat = (page: Page) => expect(stage(page)).toHaveAttribute('data-fold', 'flat');

/** Hard line breaks, so the result does not depend on the fonts of the machine. */
const FIVE_LINES = 'One.\nTwo.\nThree.\nFour is hidden.\nFive too.';

async function open(page: Page, address = '/') {
  await page.goto(address);
  await expect(headline(page)).toBeVisible();
}

async function write(page: Page, text: string) {
  await page.getByLabel('Write your own').check();
  await field(page).fill(text);
  await headline(page).click();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => void (document.documentElement.dataset.copied = text) },
    });
  });
});

test('a line added at the top pushes what mattered behind the fold', async ({ page }) => {
  await open(page);
  await write(page, 'One.\nTwo.\nThe point.');
  await expect(headline(page)).toHaveText('Nothing is behind the fold.');
  await expect(stage(page)).toHaveAttribute('data-fold', 'none');

  await field(page).evaluate((element: HTMLTextAreaElement) => {
    element.focus();
    element.setSelectionRange(0, 0);
  });
  await page.keyboard.type('Zero.');
  await page.keyboard.press('Enter');
  await folded(page);
  await expect(headline(page)).toHaveText('2 words are behind the fold.');
  await expect(page.locator('.lastLine')).toHaveText(/^Two\.\s…more$/);
  await expect(page.locator('#sheet-state')).toContainText('The reader sees: Zero. One. Two.');
});

test('the sheet lies flat to write below the crease and folds when the writer leaves', async ({ page }) => {
  await open(page);
  await write(page, FIVE_LINES);
  await folded(page);
  await field(page).evaluate((element: HTMLTextAreaElement) => {
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
  });
  await page.keyboard.type(' And six.');
  await flat(page);
  await page.keyboard.press('Escape');
  await folded(page);
  await expect(headline(page)).toHaveText('7 words are behind the fold.');
});

test('the tab opens the sheet with a click and with the keyboard', async ({ page }) => {
  await open(page);
  await folded(page);
  const pull = page.getByRole('button', { name: 'Pull to read the rest' });
  await expect(pull).toHaveAttribute('aria-expanded', 'false');
  await pull.click();
  await flat(page);
  await expect(page.locator('#sheet-state')).toHaveText('The sheet lies flat and shows the whole post.');

  const fold = page.getByRole('button', { name: 'Fold it again' });
  await fold.focus();
  await page.keyboard.press('Enter');
  await folded(page);
  await page.keyboard.press('ArrowDown');
  await flat(page);
  await page.keyboard.press('ArrowUp');
  await folded(page);
});

/** Takes the tab and moves it to a height on the screen, without letting go. */
async function pullTo(page: Page, height: number) {
  const tab = page.locator('.tab');
  await tab.scrollIntoViewIfNeeded();
  const box = await tab.boundingBox();
  if (!box) throw new Error('The tab is not on the page.');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, (y + height) / 2);
  await page.mouse.move(x, height);
  return { from: y, to: (await tab.boundingBox())?.y ?? 0 };
}

test('the sheet follows the hand and falls back when let go early', async ({ page }) => {
  await open(page);
  await folded(page);
  const { from, to } = await pullTo(page, 720);
  expect(to).toBeGreaterThan(from + 60);
  await page.mouse.up();
  await folded(page);
});

test('the sheet can be pulled flat inside any window, and stays', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [1440, 780], [1024, 768], [390, 664]] as const) {
    await page.setViewportSize({ width, height });
    await open(page);
    await folded(page);
    await pullTo(page, height - 12);
    await page.mouse.up();
    await flat(page);
  }
});

test('the controls keep their place whatever the sheet says', async ({ page }) => {
  for (const address of ['/', '/?lang=ar']) {
    for (const width of [768, 1180, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, address);
      const places = new Set<number>();
      for (const index of [1, 2, 3]) {
        await page.locator('.sheets input').nth(index).check();
        await folded(page);
        places.add(await page.locator('.dock').evaluate((element) => Math.round(element.getBoundingClientRect().top)));
      }
      expect(places.size, `${address} at ${width}: ${[...places].join(', ')}`).toBe(1);
    }
  }
});

test('faked letters become real ones, can be undone, and copy gives the sheet as it is', async ({ page }) => {
  const faked = '𝗠𝗼𝘀𝘁 𝗽𝗲𝗼𝗽𝗹𝗲 stop here 👩🏽‍💻.\nTwo.\nThree.\nFour.';
  await open(page);
  await write(page, faked);
  await page.getByRole('button', { name: 'Use real letters' }).click();
  await expect(field(page)).toHaveValue('Most people stop here 👩🏽‍💻.\nTwo.\nThree.\nFour.');
  await expect(news(page)).toContainText('10 letters are real letters again.');
  await news(page).getByRole('button', { name: 'Undo' }).click();
  await expect(field(page)).toHaveValue(faked);

  await page.getByRole('button', { name: 'Copy the post' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-copied', faked);
  await expect(news(page)).toHaveText('Copied 42 characters, exactly as on the sheet.');
});

test('copy says which invisible mark a fix has added', async ({ page }) => {
  await open(page);
  await write(page, 'Onboarding ليس صفحة ترحيب للعميل الجديد');
  await page.getByRole('button', { name: 'Add an invisible mark' }).click();
  await expect(field(page)).toHaveValue('\u200FOnboarding ليس صفحة ترحيب للعميل الجديد');
  await page.getByRole('button', { name: 'Copy the post' }).click();
  await expect(news(page)).toContainText('One is invisible: a direction mark in line 1.');
});

test('each screen gets its own count, and equal cuts are said in words', async ({ page }) => {
  await open(page);
  const tile = (name: string) => page.locator('.screens label').filter({ hasText: name });
  await write(page, `${'word '.repeat(80).trim()}.`);
  const counts = await Promise.all(
    ['Phone', 'Desktop'].map(async (name) => Number.parseInt((await tile(name).locator('small').textContent()) ?? '')),
  );
  expect(counts[0]).toBeGreaterThan(10);
  expect(counts[1]).toBeGreaterThan(counts[0] ?? 0);
  await page.getByLabel('Desktop').check();
  await expect(headline(page)).toHaveText(`${80 - (counts[1] ?? 0)} words are behind the fold.`);

  await write(page, FIVE_LINES);
  await expect(tile('Phone').locator('small')).toHaveText('Same cut here');
});

test('an empty sheet, a post over the limit and a very long paste are all handled', async ({ page }) => {
  await open(page);
  await page.getByLabel('Write your own').check();
  await expect(headline(page)).toHaveText('A clean sheet.');
  await expect(page.getByRole('button', { name: 'Copy the post' })).toBeDisabled();
  await write(page, 'word '.repeat(601));
  await expect(news(page)).toHaveText('3,005 of 3,000 characters, 5 too many');
  await write(page, 'A line of text that goes on.\n'.repeat(900));
  await folded(page);
  await expect(page.locator('.tab')).toBeInViewport();
});

test('drafts come back after a reload, and damaged storage does not stop the page', async ({ page }) => {
  await open(page);
  await write(page, 'A draft worth keeping.');
  await page.getByLabel('Desktop').check();
  await page.waitForTimeout(400);
  await page.reload();
  await expect(field(page)).toHaveValue('A draft worth keeping.');
  await expect(page.getByLabel('Desktop')).toBeChecked();

  await page.evaluate(() => localStorage.setItem('fold:desk', '{"sheet":7,"texts":{"own":null,"buried":"Kept."}'));
  await page.reload();
  await folded(page);
  await page.evaluate(() => localStorage.setItem('fold:desk', '{"sheet":7,"texts":{"own":null,"buried":"Kept."}}'));
  await page.reload();
  await expect(field(page)).toHaveValue('Kept.');
});

test('the page still works, and says so, when the browser keeps nothing', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Denied', 'SecurityError');
      },
    });
  });
  await open(page);
  await expect(news(page)).toHaveText('This browser does not keep drafts. Copy your post before you leave.');
  await folded(page);
});

test('the motion ends folded for people who did not ask for less of it', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await open(page);
  await folded(page);
  const edge = () => page.locator('.tab').evaluate((element) => element.getBoundingClientRect().top);
  await expect
    .poll(async () => {
      const before = await edge();
      await page.waitForTimeout(150);
      return Math.abs((await edge()) - before);
    })
    .toBe(0);
  await context.close();
});

test('Arabic on a phone is mirrored, remembered in the address and works by touch', async ({ browser, browserName }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: browserName !== 'firefox',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByRole('button', { name: 'العربية' }).tap();
  await expect(page).toHaveURL(/\?lang=ar$/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(headline(page)).toContainText('خلف الطيّة');

  await page.getByLabel('عربي مع إنجليزي').check();
  const notes = page.getByRole('region', { name: 'ملاحظات بالقلم' });
  await notes.getByRole('button', { name: 'أضف علامة لا تُرى' }).first().tap();
  await expect(page.getByRole('status')).toContainText('علامة اتجاه لا تُرى');

  await page.getByRole('button', { name: 'اسحب لتقرأ الباقي' }).tap();
  await flat(page);
  const copy = page.getByRole('button', { name: 'انسخ المنشور' });
  await expect(copy).toBeInViewport();
  await context.close();
});

test('nothing scrolls sideways at any width in either language', async ({ page }) => {
  for (const address of ['/', '/?lang=ar']) {
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await open(page, address);
      await expect(stage(page)).toHaveAttribute('data-fold', 'folded');
      const over = await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      });
      expect(over, `${address} at ${width}`).toBe(0);
    }
  }
});

test('?only=sheet leaves the sheet alone on its field', async ({ page }) => {
  await page.goto('/?only=sheet');
  await folded(page);
  await expect(page.locator('.bar, .say, .sheets, .dock, footer').filter({ visible: true })).toHaveCount(0);
  await page.locator('.handle').click();
  await flat(page);
});
