import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heart = '/#learn/cardiovascular-beginner';

async function cameraProbe(page: Page) {
  // Count distinct camera matrices actually sent to WebGL, not React state changes.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const get = gl.getUniformLocation;
    const send = gl.uniformMatrix4fv;
    const locations = new WeakSet<WebGLUniformLocation>();
    const matrices = new Set<string>();
    Object.assign(window, { matrices });
    gl.getUniformLocation = function(program, name) {
      const loc = get.call(this, program, name);
      if (loc && name === 'projectionMatrix') locations.add(loc);
      return loc;
    };
    gl.uniformMatrix4fv = function(loc, transpose, data, ...rest) {
      if (loc && locations.has(loc)) matrices.add(Array.from(data).map(n => n.toFixed(4)).join(','));
      return send.call(this, loc, transpose, data, ...rest);
    };
  });
}
const frames = (page: Page) => page.evaluate(() => (window as any).matrices.size);

test('camera interpolates between real targets, layers isolate and manual orbit can refocus', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await cameraProbe(page);
  const urls: string[] = [];
  page.on('request', req => { if (req.url().endsWith('.glb')) urls.push(req.url()); });
  await page.goto(heart);
  const pin = page.locator('.guide-pin');
  await expect(pin).toBeVisible();
  await expect.poll(() => frames(page)).toBeGreaterThan(2);
  await page.evaluate(() => (window as any).matrices.clear());
  await button(page, 'Next').click();
  await expect(pin).toHaveText('Right atrium (cavity)');
  await expect.poll(() => frames(page)).toBeGreaterThan(2);
  await expect(button(page, 'System')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Isolate').click();
  await expect(button(page, 'Isolate')).toHaveAttribute('aria-pressed', 'true');
  const png = (await page.locator('canvas').screenshot()).toString('base64');
  const pixels = await page.evaluate(async data => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + data;
    await img.decode();
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.drawImage(img, 0, 0, 300, 150);
    const rgba = ctx.getImageData(0, 0, 300, 150).data;
    let red = 0;
    for (let i = 0; i < rgba.length; i += 4)
      if (rgba[i] > 160 && rgba[i] > rgba[i+1] * 1.6 && rgba[i] > rgba[i+2] * 1.6) red++;
    return red;
  }, png);
  expect(pixels).toBeGreaterThan(300);
  await button(page, 'Auto · 15s').click();
  await button(page, 'Rotate right').click();
  await expect(button(page, 'Pause')).toHaveCount(0);
  await button(page, 'Return to guide').click();
  await button(page, 'Previous').click();
  await expect(pin).toHaveText('Superior vena cava');
  expect(urls.map(url => url.split('/').pop()).sort()).toEqual(['organs.glb', 'skeleton.glb', 'vessels.glb']);
  await button(page, 'Next').click();
  await button(page, 'Inspect in Atlas').click();
  const panel = page.getByRole('complementary', { name: /Selected anatomical structure details/i });
  await expect(panel.getByText('Right atrium (cavity)', { exact: true }).first()).toBeVisible();
  await page.goBack();
  await expect(pin).toHaveText('Right atrium (cavity)');
});

test('pick the vena cava, reload mid-assessment, score once, revise and reset only guided progress', async ({page}) => {
  await page.setViewportSize({ width: 1366, height: 850 });
  await page.goto('/#learn');
  await button(page, 'Mark Complete').click();
  await page.getByRole('button', { name: /Beginner Into the right heart/ }).click();
  await button(page, 'Bookmark Into the right heart').click();
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  await button(page, 'Start checks').click();
  await expect(page.locator('.guide-pin')).toHaveCount(0);
  // Anterior view: the superior vena cava projects above the right atrium.
  await page.locator('canvas').click({ position: { x: 248, y: 181 } });
  await button(page, 'Check answer').click();
  await expect(page.getByText('Correct · Superior vena cava')).toBeVisible();
  await button(page, 'Next').click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Which structure fits this clue?' })).toBeVisible();
  await expect(button(page, 'Bookmark Into the right heart')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('radio', { name: 'Right ventricle' }).check();
  await button(page, 'Check answer').click();
  await expect(page.getByText('Review · Right atrium')).toBeVisible();
  await button(page, 'Next').click();
  await page.getByRole('radio', { name: 'Right ventricle' }).check();
  await button(page, 'Check answer').click();
  await button(page, 'Finish lesson').click();
  await expect(page.getByText('2 of 3 correct')).toBeVisible();
  await button(page, 'Open 3D practical ↗').click();
  await expect(page.getByLabel('Anatomical system')).toHaveValue('cardiovascular');
  await page.goBack();
  await button(page, 'Review first miss').click();
  await expect(page.locator('.guide-pin')).toHaveText('Right atrium (cavity)');
  await button(page, 'Exit lesson').click();
  await page.reload();
  await page.getByRole('tab', { name: 'My Progress' }).click();
  await expect(page.getByText(/Guided anatomy · 1 of 18/)).toBeVisible();
  await expect(page.getByText(/· 2\/3/)).toHaveCount(1);
  page.once('dialog', d => d.accept());
  await button(page, 'Reset guided learning').click();
  await page.reload();
  await page.getByRole('tab', {name:'My Progress'}).click();
  await expect(page.getByText('No 3D lessons completed yet.')).toBeVisible();
  await expect(page.getByText('1 / 5')).toBeVisible();
});

test('mobile Journey link, reduced motion, keyboard navigation, resume and replay', async ({page}) => {
  await cameraProbe(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#journeys');
  await button(page, 'Guided 3D lesson ↗').click();
  await expect(page.locator('.guide-pin')).toBeVisible();
  await page.evaluate(() => (window as any).matrices.clear());
  await button(page, 'Next').press('Enter');
  await expect(page.locator('.guide-pin')).toHaveText('Right atrium (cavity)');
  await expect.poll(() => frames(page)).toBeGreaterThan(0);
  await button(page, 'Exit lesson').click();
  await expect(page.getByRole('group', {name: 'Choose a pathway'})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: /Resume: Into the right heart/ }).click();
  await expect(page.locator('.guide-pin')).toHaveText('Right atrium (cavity)');
  await button(page, 'Replay').click();
  await expect(page.locator('.guide-pin')).toHaveText('Superior vena cava');
  await expect(button(page,'Previous')).toBeDisabled();
  expect(await frames(page)).toBeLessThan(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('all six pathways render overview geometry, advance automatically and pause for checks', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.clock.install();
  await page.goto('/#learn');
  for (const name of ['Skeletal','Muscular','Cardiovascular','Respiratory','Digestive','Nervous']) {
    await page.getByRole('group', { name: 'Choose a pathway' }).getByRole('button', {name: new RegExp(name)}).click();
    await page.getByRole('button', { name: /^Advanced / }).click();
    await expect(page.locator('.guide-pin')).toBeVisible();
    await button(page, 'Auto · 15s').click();
    await button(page, 'Pause').click();
    await page.clock.fastForward(16000);
    await expect(button(page, 'Previous')).toBeDisabled();
    await button(page, 'Auto · 15s').click();
    for (const stage of ['02 Compare','03 Connect','04 Identify']) {
      await page.clock.fastForward(16000);
      await expect(button(page, stage)).toHaveAttribute('aria-current','step');
    }
    await button(page, 'Next structure').press('Enter');
    await button(page, 'Check answer').click();
    await expect(page.locator('.feedback')).toBeVisible();
    await button(page, 'Exit lesson').click();
  }
  expect(errors).toEqual([]);
});
