import { test, expect } from '@playwright/test';

test('fitting respects actual isolated heart bounds and restores the specimen', async ({ page }) => {
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await page.goto('/?benchmark#lab/cardiovascular');
  await click('Atlas + BioGuide ↗');
  await click('Overview');
  await click('Isolate');
  await click('Fit to view');
  const canvas = page.locator('canvas[data-fit]');
  const distance = async () => Number(await canvas.getAttribute('data-fit'));
  await expect(canvas).toHaveAttribute('data-frame', /^\[/);
  const close = await distance();
  expect(close).toBeGreaterThan(0);
  await click('Restore Body');
  await expect.poll(distance).toBeGreaterThan(close * 1.4);
  await click('Reset camera and layers');
  await expect(canvas).toBeVisible();
});

test('creator credit, bare URL back navigation and forward history', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name=author]')).toHaveAttribute('content', 'Shubham Sanjay Shewalkar');
  await expect(page.getByText('Designed & Developed by Shubham Sanjay Shewalkar')).toBeAttached();
  const nav = page.getByRole('navigation', { name: 'Exhibition modules' });
  const hrefs = await nav.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(hrefs).toEqual(['#lab', '#beyond', '#journeys', '#organs/heart', '#disease', '#learn', '#exam']);
  await nav.getByRole('link', { name: 'Learn', exact: true }).click();
  await expect(page.locator('.paths')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'About BIOVERSE' })).toBeAttached();
  expect(new URL(page.url()).hash).toBe('');
  await page.goForward();
  await expect(page.locator('.paths')).toBeVisible();
});

test('touch and keyboard users can open, traverse and dismiss Atlas dialogs', async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 360, height: 800 },
    reducedMotion: 'reduce',
  });
  try {
    await page.goto('/#atlas');
    const search = page.getByRole('button', { name: 'Search anatomical structures' });
    await search.tap();
    const modal = page.getByRole('dialog', { name: 'Structure search' });
    const input = modal.getByRole('textbox', { name: 'Structure name' });
    await expect(input).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    const results = modal.getByLabel('Anatomical results');
    await expect(results.getByRole('button').and(page.locator(':focus-visible'))).toHaveCount(1);

    // Focusing a virtualized row can scroll and mount new tab stops. Use the
    // empty-result state to check an exact wrap in both directions.
    await input.fill('no such anatomical structure 404');
    await expect(results).toHaveCount(0);
    const filter = modal.getByRole('combobox', { name: 'Filter by system' });
    await page.keyboard.press('Shift+Tab');
    await expect(filter).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(input).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(search).toBeFocused();
    const credits = page.getByRole('button', { name: 'Model attribution and license' });
    await credits.press('Enter');
    await expect(page.getByRole('button', { name: 'Close attribution modal' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(credits).toBeFocused();
  } finally {
    await page.close();
  }
});

test('missing WebGL leaves a readable fallback and module navigation', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : original.call(this, type, ...args);
    } as typeof original;
  });
  await page.goto('/#lab/nervous');
  await expect(page.getByRole('alert')).toContainText('WebGL');
  await page.getByRole('button', { name: 'Learn', exact: true }).click();
  await expect(page.locator('.paths')).toBeVisible();
});
