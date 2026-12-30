import { test, expect, type Page } from '@playwright/test';
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const progress = '/#learn/progress';
const key = 'bioverse_41_learning_v1';
test('new profile, personalized planner, real graded card and due queue survive reload without loading geometry', async ({
  page,
}) => {
  const glb: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('.glb')) glb.push(r.url());
  });
  await page.goto(progress);
  await expect(page.getByText(/No anatomical assessments yet/)).toBeVisible();
  await page.getByText('Edit daily plan').click();
  await page.getByLabel('Study minutes').fill('25');
  await page.getByLabel('Graded answers', { exact: true }).fill('6');
  await page.getByLabel('Priority').selectOption('respiratory');
  await btn(page, 'Save plan').click();
  await expect(page.getByRole('button', { name: /Study · Where the airway divides/ })).toBeVisible();
  await page.reload();
  await expect(page.locator('.slate')).toContainText('25 min');
  await btn(page, 'Recall Trachea').click();
  await page.getByLabel('Structure name').fill('not sure');
  await btn(page, 'Check recall').press('Enter');
  await expect(page.getByRole('status').first()).toContainText('Not quite');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByText('Due today · 1')).toBeVisible();
  await btn(page, 'Review Trachea').click();
  await page.getByLabel('Structure name').fill('windpipe');
  await page.getByLabel('Recall confidence').selectOption('Certain');
  await btn(page, 'Check recall').click();
  await expect(page.getByRole('dialog')).toContainText('Correct');
  await btn(page, 'Close card ×').click();
  await expect(page.getByText('Upcoming reviews · 1')).toBeVisible();
  expect(glb).toEqual([]);
});
test('a real plate review, targeted practice, BioGuide and return to the profile use the same evidence', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(progress);
  await btn(page, 'Identify Mandible in 3D').click();
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(btn(page, 'Next structure')).toBeEnabled();
  await page.locator('canvas').click({ position: { x: 264, y: 243 } });
  await page.getByLabel('Recall confidence').selectOption('Unsure');
  await btn(page, 'Check answer').click();
  await expect(page.getByText('Incorrect', { exact: true })).toBeVisible();
  await btn(page, 'View summary').click();
  await btn(page, 'My progress ↗').click();
  await expect(page.getByText('Due today · 1')).toBeVisible();
  await btn(page, 'Atlas + BioGuide · Mandible ↗').click();
  await btn(page, 'What should I study next?').click();
  await expect(page.getByRole('status')).toContainText('Missed on the last graded check');
  await page.goto(progress);
  await btn(page, 'Retry incorrect · 1 ↗').click();
  await expect(page.getByText(/1 of 1/).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toContainText('Mandible');
});
test('mobile lab assessment and recommendations, no mastery from viewing or playback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#lab/respiratory');
  await page.getByText('Check my understanding').click();
  await page.locator('.phase-check').getByRole('button', { name: 'Inspiration', exact: true }).click();
  await expect(page.locator('.phase-check [role=status]')).toContainText('Review');
  await btn(page, 'My progress ↗').click();
  await expect(btn(page, 'Revisit missed concept · respiratory ↗')).toBeVisible();
  await expect(page.getByText(/No anatomical assessments yet/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await btn(page, 'Revisit missed concept · respiratory ↗').click();
  await page.getByText('Check my understanding').click();
  await page.locator('.phase-check').getByRole('button', { name: 'Elastic recoil', exact: true }).click();
  await btn(page, 'My progress ↗').click();
  await expect(page.locator('.slate')).toContainText('2 of 3');
  // One correct response after a miss is 50%, not mastery.
  const panel = page
    .locator('details')
    .filter({ has: page.locator('summary.line b', { hasText: 'Respiratory' }) });
  await expect(panel.locator('summary')).toContainText('50% · Needs revision');
  await panel.locator('summary').click();
  await expect(panel).toContainText('Correct');
  await expect(panel).toContainText('Missed');
  await page.reload();
  await expect(page.locator('.slate')).toContainText('2 of 3');
});
test('legacy migration, backup, reset, rejected file and confirmed import restore records and bookmarks', async ({
  page,
}) => {
  await page.goto('/#learn');
  await page.evaluate((k) => {
    localStorage.setItem(
      k,
      JSON.stringify({ completedLessons: ['lesson-cardio-01'], savedGuides: ['cardiovascular-beginner'] }),
    );
    localStorage.setItem('bioverse_41_bookmarks_v1', '["heart"]');
  }, key);
  await page.reload();
  await page.getByRole('tab', { name: 'My Progress' }).click();
  await expect(page.getByText('1 / 5')).toBeVisible();
  await expect(page.getByText('Atlas bookmarks · 1')).toBeVisible();
  const download = page.waitForEvent('download');
  await btn(page, 'Export progress ↓').click();
  const file = await (await download).path();
  page.once('dialog', (d) => d.accept());
  await btn(page, 'Clear Local Progress').click();
  await expect(page.getByText('0 / 5')).toBeVisible();
  const input = page.locator('input[type=file]');
  await input.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  });
  await expect(page.getByText(/Import failed/)).toBeVisible();
  await expect(page.getByText('0 / 5')).toBeVisible();
  page.once('dialog', (d) => d.accept());
  await input.setInputFiles(file);
  await expect(page.getByText('Profile imported.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Atlas bookmarks · 1')).toBeVisible();
  await expect(page.getByText('1 / 5')).toBeVisible();
  await expect(page.getByRole('button', { name: /Into the right heart · Saved/ })).toBeVisible();
});

test('the practical setup keeps standard controls and launches a scoped adaptive round', async ({ page }) => {
  await page.goto('/#exam/cardiovascular');
  await expect(btn(page, 'Start practice')).toBeVisible();
  await btn(page, '3').click();
  await page.getByText('Personalized practice').click();
  await btn(page, 'Adaptive round · Beginner ↗').click();
  await expect(page.getByText(/1 of 3/).first()).toBeVisible();
  await expect(page.getByText(/Heart & great vessels/i).first()).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);
});
