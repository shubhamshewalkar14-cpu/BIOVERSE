// Serve the existing dist privately with the committed browser policies and
// an actual, unauthenticated local API. Never pass credentials to this check.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { chromium } from 'playwright';
const rules = JSON.parse(readFileSync('vercel.json', 'utf8')).headers;
const headers = Object.fromEntries(
  rules.find((r) => r.source === '/(.*)').headers.map((h) => [h.key, h.value]),
);
const origin = 'http://127.0.0.1:4178';
const api = 'http://127.0.0.1:8178';
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !/^(GEMINI|SUPABASE|BIOVERSE|DATABASE)_/i.test(k)),
);
const child = spawn(
  process.env.TEST_PYTHON || 'python',
  [
    '-m',
    'uvicorn',
    'app.main:app',
    '--app-dir',
    'backend',
    '--no-proxy-headers',
    '--host',
    '127.0.0.1',
    '--port',
    '8178',
  ],
  { env, stdio: 'ignore', windowsHide: true },
);
let browser, server;
try {
  await once(child, 'spawn');
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw Error('Local API failed to start');
    if ((await fetch(api + '/api/health').catch(() => null))?.ok) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(child.exitCode, null);
  server = await preview({
    configFile: false,
    preview: { host: '127.0.0.1', port: 4178, strictPort: true, headers, proxy: { '/api': api } },
  });
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    window.violations = [];
    const draw = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      const stage = this.canvas.closest?.('.lab-stage');
      if (stage) this.canvas.dataset.drawn = stage.dataset.system;
      return draw.apply(this, args);
    };
    document.addEventListener('securitypolicyviolation', (e) => window.violations.push(e.effectiveDirective));
  });
  let models = 0,
    errors = 0;
  page.on('pageerror', () => errors++);
  page.on('response', (r) => {
    if (r.ok() && r.url().includes('.glb')) models++;
  });
  const response = await page.goto(origin + '/?benchmark#lab/nervous');
  assert.equal(response.headers()['content-security-policy'], headers['Content-Security-Policy']);
  await page.waitForSelector('canvas[data-drawn="nervous"]');
  await page.goto(origin + '/?benchmark#atlas');
  await page.waitForSelector('canvas[data-frame]', { timeout: 60000 });
  await page.waitForFunction(
    () => JSON.parse(document.querySelector('canvas[data-frame]')?.dataset.frame || '[0]')[1] > 0,
  );
  assert.ok(models > 0);
  const result = await page.evaluate(async () => {
    const data = await fetch('/api/bioguide/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'What does the heart do?', structure_key: 'heart' }),
    });
    await document.fonts.ready;
    return [data.status, (await data.json()).source, window.violations];
  });
  assert.deepEqual(result, [200, 'local-curated', []]);
  assert.equal(errors, 0);
  assert.equal(child.exitCode, null);
  console.log(
    'Local production CSP: neural + Atlas WebGL,',
    models,
    'GLB responses, same-origin FastAPI 200, no violations or page errors',
  );
} finally {
  await browser?.close();
  await server?.close();
  child.kill();
}
