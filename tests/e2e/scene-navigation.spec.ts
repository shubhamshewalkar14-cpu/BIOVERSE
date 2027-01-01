import { devices, expect, test } from '@playwright/test';

for (const screen of ['desktop', 'mobile'] as const) {
  test.describe(`gallery scenes on ${screen}`, () => {
    const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = devices['Pixel 5'];
    test.use(screen === 'mobile'
      ? { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent }
      : { viewport: { width: 1440, height: 900 } });

    test('dissection link scrolls and preserves browser history', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/');
      const link = page.getByRole('link', { name: 'Scroll to dissect' });
      const caption = page.getByText('Scene 02 — Beneath the Surface');
      await link.click();
      await expect(page).toHaveURL(/#scene-02$/);
      await expect(caption).toBeInViewport();
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
      await expect(link).toBeInViewport();
      await page.goForward();
      await expect(page).toHaveURL(/#scene-02$/);
      await expect(caption).toBeInViewport();
    });

    for (const reducedMotion of ['reduce', 'no-preference'] as const) {
      test(`opens and reloads the scene deep link with motion ${reducedMotion}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion });
        await page.goto('/#scene-02');
        const caption = page.getByText('Scene 02 — Beneath the Surface');
        await expect(caption).toBeInViewport();
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
        await expect(page.locator('#scene-02')).toHaveCount(1);
        await page.reload();
        await expect(caption).toBeInViewport();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      });
    }
  });
}
