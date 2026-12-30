import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('3D skull picking, feedback, revision and history survive a reload', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const models: string[] = [];
  page.on('request', request => { if (request.url().endsWith('.glb')) models.push(request.url()); });
  await page.goto('/#exam');
  await page.getByLabel('Anatomical system').selectOption('skeletal');
  await page.getByLabel('Question type').selectOption('locate');
  await button(page, 'Start practice').click();
  const canvas = page.locator('canvas');
  // On this oblique skull view the forehead is above the orbit, left of the coronal suture.
  for (let i = 0; i < 6; i++) {
    const prompt = await page.getByRole('heading', { level: 2 }).innerText();
    await expect(button(page, 'Check answer')).toBeDisabled();
    await expect(button(page, 'Next structure')).toBeEnabled();
    await canvas.click({ position: { x: 264, y: 243 } });
    await expect(button(page, 'Check answer')).toBeEnabled();
    await button(page, 'Check answer').click();
    if (prompt.includes('Frontal bone')) await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    else await expect(page.getByText('Your answer: Frontal bone')).toBeVisible();
    await button(page, i === 5 ? 'View summary' : 'Next question').click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toContainText('1 / 6');
  expect(models.length).toBeGreaterThan(0);
  expect(models.every(url => url.endsWith('/bp-overview/skeleton.glb'))).toBe(true);
  await page.reload();
  await button(page, 'History').click();
  await page.getByRole('button', { name: /Skull · Practice/ }).click();
  await button(page, 'Revise missed (5)').click();
  await expect(page.getByText(/1 of 5/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).not.toContainText('Frontal bone');
  await expect(button(page, 'Next structure')).toBeEnabled();
  await button(page, 'Next structure').press('ArrowRight');
  await expect(page.getByText('Structure 1 / 6')).toBeVisible();
  await button(page, 'Check answer').press('Enter');
  await expect(button(page, 'Next question')).toBeVisible();
});

test('mobile typed identification, camera controls and learning entry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#learn');
  await button(page, '3D Anatomy Practical').click();
  await page.getByLabel('Anatomical system').selectOption('cardiovascular');
  await page.getByLabel('Question type').selectOption('name');
  await button(page, '3').click();
  await button(page, 'Start practice').click();
  const names: Record<string, string> = {
    'Receives the pulmonary veins.': 'Left atrium',
    'Receives both venae cavae.': 'Right atrium (cavity)',
    'Pumps blood into the aorta.': 'Left ventricle',
    'Pumps blood through the pulmonary valve.': 'Right ventricle',
    'Divides into the right and left pulmonary arteries.': 'Pulmonary trunk',
    'Returns blood from the head and upper limbs to the heart.': 'SVC',
  };
  for (let i = 0; i < 3; i++) {
    const input = page.getByLabel('Structure name');
    await input.fill(names[await page.locator('.clue').innerText()]);
    await expect(button(page, 'Check answer')).toBeEnabled();
    if (!i) {
      const canvas = page.locator('canvas');
      const before = await canvas.screenshot();
      await button(page, 'Rotate right').click();
      await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false);
      await button(page, 'Reset view').click();
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390);
    }
    await input.press('Enter');
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    await button(page, i === 2 ? 'View summary' : 'Next question').click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toContainText('100%');
  await expect(page.getByText(/Revise missed/)).toHaveCount(0);
});

test('timed multiple choice defers feedback, expires unanswered items and scores once', async ({ page }) => {
  const time = Date.now();
  await page.clock.setFixedTime(time);
  await page.goto('/#exam');
  await button(page, 'Exam').click();
  await button(page, 'Advanced').click();
  await page.getByLabel('Anatomical system').selectOption('digestive');
  await page.getByLabel('Question type').selectOption('choice');
  await button(page, '3').click();
  await button(page, 'Start exam').click();
  await expect(page.getByRole('radio')).toHaveCount(6);
  for (let i = 0; i < 3; i++) {
    await expect(page.getByText(new RegExp((i + 1) + ' of 3'))).toBeVisible();
    await page.getByRole('radio').first().check();
    await expect(button(page, 'Submit answer')).toBeEnabled();
    await expect(page.locator('.feedback')).toHaveCount(0);
    if (i === 0) await button(page, 'Submit answer').click();
    else await page.clock.setFixedTime(time + i * 21000);
  }
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/^[01] \/ 3/);
  await button(page, 'Review question 2, incorrect').click();
  await expect(page.getByText('Your answer: Time expired')).toBeVisible();
  await button(page, 'History').click();
  await expect(page.locator('.history-row')).toHaveCount(1);
});

test('mixed round changes plates, handles all formats and recovers from a failed layer', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/bp-overview/skeleton.glb', route => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto('/#exam');
  await button(page, 'Retry').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByText('Preparing specimen…')).toHaveCount(0);
  await button(page, 'Intermediate').click();
  await button(page, 'Start practice').click();
  const plates = new Set<string>();
  const types = new Set<string>();
  for (let i = 0; i < 6; i++) {
    const title = await page.getByRole('heading', { level: 2 }).innerText();
    plates.add(await page.locator('.plate-head').innerText());
    if (title.startsWith('Locate')) {
      types.add('locate');
      await button(page, 'Next structure').click();
    } else if (title.startsWith('Name')) {
      types.add('name');
      await page.getByLabel('Structure name').fill('unsure');
    } else {
      types.add('choice');
      await expect(page.getByRole('radio')).toHaveCount(4);
      await page.getByRole('radio').first().check();
    }
    await button(page, 'Check answer').click();
    await expect(page.locator('.feedback h3')).toBeVisible();
    await button(page, i === 5 ? 'View summary' : 'Next question').click();
  }
  await expect(page.getByText('Practice summary')).toBeVisible();
  expect(plates.size).toBe(6);
  expect(types.size).toBe(3);
  expect(errors).toEqual([]);
});
