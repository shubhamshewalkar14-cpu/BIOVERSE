// Exercise every public lesson and monograph against a built, local-only site.
import { chromium } from 'playwright';
import { preview } from 'vite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const remote = process.env.BASE_URL && new URL(process.env.BASE_URL);
assert(!remote || remote.protocol === 'https:', 'Use HTTPS for a remote check');
const origin = remote ? remote.origin : 'http://127.0.0.1:4197';
const rules = JSON.parse(readFileSync('vercel.json', 'utf8')).headers;
const headers = Object.fromEntries(rules.find(r => r.source === '/(.*)').headers.map(h => [h.key, h.value]));
const server = !remote && await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4197, strictPort: true, headers } });
const failures = [];
const systems = ['skeletal', 'muscular', 'cardiovascular', 'nervous', 'respiratory', 'digestive'];
const organs = { heart: [14], brain: [97], lungs: [58], liver: [26], kidneys: [22,24], stomach: [4], eyes: [23,23], spine: [50] };
let browser;
try {
  browser = await chromium.launch({ args: ['--enable-gpu', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: {width: 390, height: 844}, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(45000);
  page.on('request', req => {
    const url = new URL(req.url());
    if (['https:', 'http:'].includes(url.protocol) && (url.origin !== origin || url.pathname.startsWith('/api/'))) {
      failures.push('unexpected network dependency');
    }
  });
  page.on('pageerror', e => failures.push(e.name));
  page.on('response', r => { if (r.status() >= 400) failures.push(r.status()); });
  await page.exposeFunction('reportCsp', directive => failures.push(directive));
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => window.reportCsp(e.effectiveDirective)));
  const check = async () => {
    assert.equal(await page.locator('[role="alert"]').count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(failures, []);
  };
  let count = 0;
  for (const system of systems) {
    for (const level of ['beginner','intermediate','advanced']) {
      const lesson = system + '-' + level;
      await page.goto(origin + '/?lesson=' + lesson + '#learn/' + lesson);
      const pin = page.locator('.guide-pin');
      await pin.waitFor();
      const labels = new Set();
      for (let i=0; i<3; i++) {
        if (i) await page.getByRole('button', { name:'Next', exact:true }).tap();
        await page.waitForFunction(previous => {
          const text = document.querySelector('.guide-pin')?.innerText.trim();
          return text && !previous.includes(text);
        }, [...labels]);
        labels.add((await pin.innerText()).trim());
        count++;
      }
      assert.equal(labels.size, 3);
      await page.getByRole('button', { name:'Start checks', exact:true }).waitFor();
      await check();
    }
    console.log('Three lessons:', system);
  }
  let specimens = 0;
  for (const [slug, counts] of Object.entries(organs)) {
    await page.goto(origin + '/?organ=' + slug + '#organs/' + slug);
    for (const [i, n] of counts.entries()) {
      const filter = page.getByLabel('Filter internal structures');
      if (i) {
        const model = page.waitForResponse(r => r.url().endsWith('right.glb') && r.ok());
        await page.getByLabel('Reference side').selectOption('right');
        await model;
      }
      await page.getByPlaceholder('Search all ' + n + ' structures', {exact:true}).waitFor();
      const buttons = filter.locator('xpath=following-sibling::div[1]//button');
      assert.equal(await buttons.count(), n);
      const label = (await buttons.first().textContent()).trim();
      await filter.fill(label);
      await buttons.first().tap();
      await page.locator('button strong').filter({hasText:label}).first().waitFor();
      await check();
      specimens++;
    }
    console.log('Inspected:', slug);
  }
  console.log(count, 'guided stops and', specimens, 'interactive reference specimens passed.');
} finally {
  await browser?.close();
  await server?.close?.();
}
