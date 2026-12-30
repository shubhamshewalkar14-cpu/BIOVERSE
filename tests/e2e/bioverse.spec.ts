import { expect, test } from '@playwright/test';

async function waitForCanvasReady(page: import('@playwright/test').Page) {
  await page.locator('canvas').first().waitFor({ state: 'visible', timeout: 45000 });
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      )
  );
  await page.waitForTimeout(350);
}

test.describe('BIOVERSE — End-to-End Verification (Phases 1–5)', () => {
  test('Gallery exhibition, layer peeling, systems ledger, and cardiac controls', async ({ page }) => {
    const errors: string[] = [];
    const failed: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('requestfailed', (req) => failed.push(`${req.url()} (${req.failure()?.errorText})`));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForCanvasReady(page);

    await expect(page.getByRole('heading', { name: /The Universe Within/i })).toBeVisible();

    const tabs = page.locator('[role="tab"]');
    await expect(tabs).toHaveCount(5);
    await tabs.nth(1).click();
    await expect(page.getByRole('heading', { name: 'Musculature' })).toBeVisible();
    await tabs.nth(2).click();
    await expect(page.getByRole('heading', { name: 'Skeleton' })).toBeVisible();
    await tabs.nth(3).click();
    await expect(page.getByRole('heading', { name: 'Internal Organs' })).toBeVisible();
    await tabs.nth(4).click();
    await expect(page.getByRole('heading', { name: 'Circulatory System' })).toBeVisible();

    await expect(page.locator('#scene-03 article')).toHaveCount(11);

    await page.locator('#scene-04').scrollIntoViewIfNeeded();
    await expect(page.getByRole('heading', { name: /Inside the Heart/i })).toBeVisible();
    await page.getByRole('button', { name: /Pause Pulse/i }).click();
    await expect(page.getByRole('button', { name: /Resume Pulse/i })).toBeVisible();

    expect(failed, `Failed network requests: ${failed.join(', ')}`).toEqual([]);
    expect(errors, `Console errors: ${errors.join(', ')}`).toEqual([]);
  });

  test('Atlas explorer: alias search, BioGuide, isolate, clipping undo/redo, bookmark, female switch', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#atlas', { waitUntil: 'domcontentloaded' });
    await waitForCanvasReady(page);

    // Search using everyday alias "windpipe" -> Trachea
    await page.getByRole('button', { name: 'Search anatomical structures' }).click();
    await page.locator('input[placeholder*="Search heart"]').fill('windpipe');
    await expect(page.getByRole('button', { name: /Trachea/i }).first()).toBeVisible();

    // Select Heart
    await page.locator('input[placeholder*="Search heart"]').fill('heart');
    await page.getByRole('button', { name: /Heart/i }).first().click();

    const panel = page.getByRole('complementary', { name: /Selected anatomical structure details/i });
    await expect(panel).toBeVisible();
    await expect(panel.getByText('Cor', { exact: true })).toBeVisible();

    // Bookmark heart
    await panel.getByRole('button', { name: /Bookmark structure/i }).click();

    // Integrated BioGuide AI tab (local fallback)
    await panel.getByRole('button', { name: 'BioGuide AI' }).click();
    await panel.getByRole('button', { name: 'What does this structure do?' }).click();
    await expect(panel.getByText(/Local curated/i).first()).toBeVisible();

    // Overview -> Isolate / Restore
    await panel.getByRole('button', { name: 'Overview' }).click();
    await panel.getByRole('button', { name: 'Isolate' }).click();
    await expect(panel.getByRole('button', { name: 'Restore Body' })).toBeVisible();
    await panel.getByRole('button', { name: 'Restore Body' }).click();

    // Cross-section clipping plane + Undo/Redo
    await page.getByTitle(/Cross-section/i).click();
    const dissect = page.getByRole('complementary', { name: /Virtual dissection tools/i });
    await dissect.getByRole('button', { name: 'Sagittal' }).click();
    await expect(page.getByText(/Sagittal plane — divides Left \/ Right/i)).toBeVisible();
    await dissect.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText(/Sagittal plane — divides Left \/ Right/i)).toBeHidden();
    await dissect.getByRole('button', { name: 'Redo' }).click();
    await expect(page.getByText(/Sagittal plane — divides Left \/ Right/i)).toBeVisible();

    // Switch to Female specimen & verify female-only anatomy in search
    await page.getByRole('button', { name: 'female', exact: true }).click();
    await waitForCanvasReady(page);
    await page.getByRole('button', { name: 'Search anatomical structures' }).click();
    await page.locator('input[placeholder*="Search heart"]').fill('uterus');
    await expect(page.getByRole('button', { name: /Uterus/i }).first()).toBeVisible();

    expect(errors, `Console errors: ${errors.join(', ')}`).toEqual([]);
  });

  test('Simulation Lab, Beyond, Journeys, Organs, Disease Lab, and Learning Hub persistence', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });

    // Simulation Lab
    await page.goto('/#lab', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Living Mechanics/i })).toBeVisible();
    await page.getByRole('button', { name: /Nervous System/i }).click();
    await expect(page.getByRole('img', { name: /Neuron action potential/i })).toBeVisible();
    await page.getByRole('button', { name: /Muscular Pair/i }).click();
    await expect(page.getByRole('img', { name: /Biceps and triceps/i })).toBeVisible();

    // Beyond the Visible
    await page.goto('/#beyond', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Beyond the Visible/i })).toBeVisible();
    await page.getByRole('button', { name: /Mitochondria/i }).click();
    await expect(page.getByRole('img', { name: /mitochondrion schematic/i })).toBeVisible();

    // Journey Within + checkpoint
    await page.goto('/#journeys', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Journey Within/i })).toBeVisible();
    await page.getByRole('button', { name: 'Right atrium', exact: true }).click();
    await expect(page.getByText(/Correct —/i)).toBeVisible();

    // Organ Monographs
    await page.goto('/#organs/heart', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Heart', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /02 Brain/i }).click();
    await expect(page.getByRole('heading', { name: 'Brain', exact: true })).toBeVisible();

    // Disease Comparison Lab
    await page.goto('/#disease', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Healthy vs\. Affected/i })).toBeVisible();
    await page.getByRole('button', { name: /Osteoporosis/i }).click();
    await expect(page.getByText(/Low-Density Osteoporotic Matrix/i)).toBeVisible();

    // Learning Hub + localStorage persistence
    await page.goto('/#learn', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Mark Complete' }).click();
    await expect(page.getByRole('button', { name: 'Lesson Completed' })).toBeVisible();
    await page.getByRole('tab', { name: 'Flashcards' }).click();
    await page.getByRole('button', { name: 'Mark Mastered' }).click();
    await page.getByRole('tab', { name: 'My Progress' }).click();
    await expect(page.getByText('1 / 5')).toBeVisible();
    await expect(page.getByText('1 / 10')).toBeVisible();

    expect(errors, `Console errors: ${errors.join(', ')}`).toEqual([]);
  });

  test('Mobile viewport (390x844) renders usable navigation and Layers drawer', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#gallery', { waitUntil: 'domcontentloaded' });
    await waitForCanvasReady(page);
    await expect(page.getByRole('heading', { name: /The Universe Within/i })).toBeVisible();

    await page.goto('/#atlas', { waitUntil: 'domcontentloaded' });
    await waitForCanvasReady(page);
    await page.getByRole('button', { name: 'Layers', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Skeleton', exact: true })).toBeVisible();
  });
});
