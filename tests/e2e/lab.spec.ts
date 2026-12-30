import { test, expect, type Page } from '@playwright/test';

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const time = (p: Page) => p.getByLabel('Simulation timeline scrubber');
const graph = (p: Page) => p.locator('.trace circle');

test('heart valves, chart cursor and playback follow a single timeline', async ({ page }) => {
  await page.goto('/#lab/cardiovascular');
  await expect(button(page, 'Play')).toBeVisible();
  await button(page, 'Reset simulation').click();
  await expect(time(page)).toHaveValue('0');
  await expect(page.locator('.trace p')).toContainText('AV open · Semilunar closed');
  await button(page, 'Single frame').press('Enter');
  await expect(graph(page)).toHaveAttribute('cx', '6');
  await page.getByRole('button', { name: /04Ejection|04 Ejection/ }).click();
  await expect(page.locator('.trace p')).toContainText('AV closed · Semilunar open');
  await expect(page.locator('.lab-stage')).toHaveAttribute('data-phase', '3');
  const pin = page.locator('.lab-pin');
  await expect(pin).toHaveText('Left ventricle');
  const left = await pin.evaluate((el) => el.style.left);
  await page.locator('.lab-stage').press('ArrowRight');
  await expect.poll(() => pin.evaluate((el) => el.style.left)).not.toBe(left);
  await page.locator('.lab-stage').press('Home');
  await button(page, 'Exercise').click();
  await expect(page.getByLabel('Heart rate')).toHaveValue('112');
  await page.getByLabel('Playback speed').selectOption('0.125');
  await button(page, 'Play').click();
  await expect.poll(async () => Number(await time(page).inputValue())).not.toBe(0.55);
  await button(page, 'Pause').click();
  const cursor = await graph(page).getAttribute('cx');
  await page.waitForTimeout(350);
  expect(await graph(page).getAttribute('cx')).toBe(cursor);
  await button(page, 'Isolated cutaway').click();
  await expect(page.getByRole('img', { name: /Cardiac cycle.*Isolated/ })).toBeVisible();
});

test('mobile presets, keyboard stepping, summation and subthreshold stimulation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#lab/respiratory');
  await button(page, 'Exercise').click();
  await expect(page.getByLabel('Breathing rate')).toHaveValue('28');
  await button(page, 'Gas exchange').click();
  await button(page, 'Next step').press('Enter');
  await expect(page.locator('.lab-detail')).toContainText('partial-pressure');
  await page.getByRole('button', { name: /Muscular Pair/ }).click();
  const before = Number(await graph(page).getAttribute('cy'));
  await button(page, 'Summation').click();
  expect(Number(await graph(page).getAttribute('cy'))).toBeLessThan(before);
  await button(page, 'Elbow lever').click();
  await expect(page.locator('.lab-stage svg')).toBeVisible();
  await page.getByRole('button', { name: /Nervous System/ }).click();
  await button(page, 'Weak').click();
  await expect(page.locator('.trace p')).toContainText('no release');
  await page.locator('.phase-list button').last().click();
  await expect(page.locator('.phase-list [aria-current]')).toContainText('No synaptic release');
  await expect(page.locator('.lab-detail')).toContainText('No action potential');
  await button(page, 'Firing').click();
  await page.getByRole('button', { name: /Synaptic release/ }).click();
  await expect(page.locator('.trace p')).toContainText('Transmitter release');
  await button(page, 'Stimulate').click();
  await expect(button(page, 'Pause')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('all six mechanisms draw WebGL without anatomy downloads and release render loops on exit', async ({
  page,
}) => {
  const errors: string[] = [],
    models: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.url().includes('.glb')) models.push(r.url());
  });
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype,
      draw = gl.drawElements;
    gl.drawElements = function (...args) {
      const canvas = this.canvas as HTMLCanvasElement;
      canvas.dataset.drawn = canvas.closest<HTMLElement>('.lab-stage')?.dataset.system ?? '';
      (window as any).draws = ((window as any).draws ?? 0) + 1;
      return draw.apply(this, args);
    };
  });
  await page.goto('/#lab');
  const original = await page.locator('.lab-stage canvas').elementHandle();
  for (let i = 0; i < 2; i++) {
    for (const name of [
      'Cardiovascular',
      'Digestive',
      'Respiratory',
      'Muscular Pair',
      'Nervous System',
      'Renal',
    ]) {
      await page
        .getByRole('navigation', { name: 'Physiology systems' })
        .getByRole('button', { name: new RegExp(name) })
        .click();
      const id = name.split(' ')[0].toLowerCase();
      await expect(page.locator('.lab-stage canvas')).toHaveAttribute('data-drawn', id);
      expect(await original.evaluate((el) => el.isConnected)).toBe(true);
      await button(page, 'Play').click();
      await expect.poll(async () => Number(await time(page).inputValue())).not.toBe(0.5);
    }
  }
  expect(models).toEqual([]);
  await page.getByRole('button', { name: /Movement Lab/ }).click();
  await expect(page.getByRole('img', { name: /Elbow Flexion/ })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.waitForTimeout(650);
  const draws = () => page.evaluate(() => (window as any).draws);
  const old = await draws();
  await page.waitForTimeout(350);
  expect(await draws()).toBe(old);
  expect(errors).toEqual([]);
});

test('renal balance, organ and Atlas links; lesson and practical use the active system', async ({ page }) => {
  await page.goto('/#lab/renal');
  await time(page).press('End');
  await expect(page.locator('.trace p')).toContainText('1.0 / 100');
  await button(page, 'Anatomy').click();
  await expect(page.getByText('Reference mesh')).toBeVisible();
  await expect(page.locator('.atlas-loading')).toHaveCount(0);
  await button(page, 'Monograph ↗').click();
  await expect(page.getByRole('heading', { name: 'Kidneys', exact: true })).toBeVisible();
  await page.goBack();
  await button(page, 'Atlas + BioGuide ↗').click();
  await expect(page.getByRole('button', { name: 'What does this structure do?' })).toBeVisible();
  await button(page, 'Explore physiology ↗').click();
  await expect(page).toHaveURL(/#lab\/renal/);
  await page.getByRole('button', { name: /Digestive/ }).click();
  await button(page, 'Guided lesson ↗').click();
  await expect(page).toHaveURL(/#learn\/digestive-beginner/);
  await button(page, 'Physiology ↗').click();
  await button(page, 'Practical ↗').click();
  await expect(page.getByLabel('Anatomical system')).toHaveValue('digestive');
});
