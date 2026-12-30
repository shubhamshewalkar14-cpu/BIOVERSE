// Verify the actual static artifact locally or against an approved preview.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { preview } from 'vite';

const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
const manifest = JSON.parse(readFileSync('staging-assets.json', 'utf8'));
const siteHeaders = config.headers.find(rule => rule.source === '/(.*)').headers;
const modelHeaders = config.headers.find(rule => rule.source === '/models/(.*)').headers;
const local = new URL('http://127.0.0.1:4197');
const target = new URL(process.env.BASE_URL || local.href);
assert(target.protocol === 'https:' || target.href === local.href, 'Use HTTPS for a remote check');
assert.equal(target.href, target.origin + '/', 'Supply only the origin');

const server = process.env.BASE_URL ? undefined : await preview({
  configFile: false,
  appType: 'mpa',
  plugins: [{
    name: 'model-response-headers',
    configurePreviewServer({ middlewares }) {
      middlewares.use((req, res, next) => {
        if (req.url.startsWith('/models/')) {
          for (const { key, value } of modelHeaders) res.setHeader(key, value);
        }
        next();
      });
    },
  }],
  preview: {
    host: local.hostname, port: Number(local.port), strictPort: true,
    headers: Object.fromEntries(siteHeaders.map(({ key, value }) => [key, value])),
  },
});

async function load(path) {
  const response = await fetch(new URL(path, target), {
    redirect: 'error',
    signal: AbortSignal.timeout(45_000),
  });
  return response;
}

try {
  const index = await load('/');
  assert.equal(index.status, 200);
  assert.match(index.headers.get('content-type') ?? '', /^text\/html\b/);
  assert.match(await index.text(), /BIOVERSE 4\.1/);
  for (const { key, value } of siteHeaders) {
    const actual = index.headers.get(key);
    if (key.toLowerCase() === 'x-robots-tag') {
      // Vercel can add its own identical noindex directive to previews.
      assert(actual?.split(',').some(directive => directive.trim() === value), key);
    } else {
      assert.equal(actual, value, key);
    }
  }

  assert.equal((await load('/api/health')).status, 404, 'Unexpected backend or catch-all');
  assert.equal((await load('/models/not-an-atlas-model.glb')).status, 404, 'Missing model must not return HTML 200');
  let glbs = 0;
  let bytes = 0;
  const times = [];
  for (const { path, sha256 } of manifest.allowedAssets) {
    const started = performance.now();
    const response = await load('/' + path.slice('public/'.length));
    assert.equal(response.status, 200, path);
    const body = Buffer.from(await response.arrayBuffer());
    assert.equal(createHash('sha256').update(body).digest('hex'), sha256, path);
    if (!path.endsWith('.glb')) continue;
    assert.equal(body.toString('ascii', 0, 4), 'glTF');
    for (const { key, value } of modelHeaders) assert.equal(response.headers.get(key), value, key);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    glbs++;
    bytes += body.length;
    times.push(performance.now() - started);
  }
  assert.equal(glbs, 19);
  console.log(
    (server ? 'Local static' : 'Hosted static') + ' checks passed:',
    glbs + ' GLBs, ' + bytes + ' decoded GLB bytes, ' + manifest.allowedAssets.length + ' exact assets and notices.',
    'Sequential GLB request times (including full response body): ' +
      Math.round(Math.min(...times)) + 'â€“' + Math.round(Math.max(...times)) + ' ms.',
  );
  if (process.argv.includes('--browser')) {
    // Keep I/O asynchronous: the browser suite may use our local server.
    const { spawn } = await import('node:child_process');
    const browser = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test'], {
      stdio: 'inherit',
      env: { ...process.env, BASE_URL: target.origin },
    });
    const status = await new Promise((resolve, reject) => {
      browser.once('exit', resolve);
      browser.once('error', reject);
    });
    assert.equal(status, 0, 'Playwright static workflow checks failed');
  }
} finally {
  await server?.close();
}
