import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium, devices } from 'playwright';
import { preview } from 'vite';

const builds = process.argv.slice(2);
assert(builds.length, 'Pass one or more Vite output directories.');
const reducedMotion = process.env.MOBILE_REDUCED_MOTION === '1' ? 'reduce' : 'no-preference';
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const samples = new Map(builds.map(build => [build, []]));

function compressBuild(build) {
  const assets = join(build, 'assets');
  const compressed = new Map(readdirSync(assets).filter(name => /\.(js|css)$/.test(name)).map(name => [
    '/assets/' + name, gzipSync(readFileSync(join(assets, name))),
  ]));
  return {
    name: 'benchmark-gzip',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0];
        const body = compressed.get(path);
        if (!body || !req.headers['accept-encoding']?.includes('gzip')) return next();
        res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'text/css');
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Content-Length', body.length);
        res.end(body);
      });
    },
  };
}

async function measure(url) {
  const context = await browser.newContext({ ...devices['Pixel 5'], reducedMotion });
  try {
    await context.addInitScript(() => {
      window.audit = { lcp: 0, element: null, longTaskMs: 0, cls: 0 };
      let sessionStart = 0;
      let lastShift = 0;
      let sessionScore = 0;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          window.audit.lcp = entry.startTime;
          window.audit.element = entry.element?.tagName ?? null;
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) window.audit.longTaskMs += entry.duration;
      }).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          if (!sessionScore || entry.startTime - lastShift >= 1000 || entry.startTime - sessionStart >= 5000) {
            sessionStart = entry.startTime;
            sessionScore = 0;
          }
          lastShift = entry.startTime;
          sessionScore += entry.value;
          window.audit.cls = Math.max(window.audit.cls, sessionScore);
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.waitForFunction(() => performance.now() >= 16_000, undefined, { timeout: 25_000 });
    const sample = await page.evaluate(() => {
      const { lcp, element, longTaskMs, cls } = window.audit;
      const beforeLcp = performance.getEntriesByType('resource').filter(entry => entry.startTime < lcp);
      return {
        lcp: Math.round(lcp), element, cls: Number(cls.toFixed(4)),
        fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
        ttfb: Math.round(performance.getEntriesByType('navigation')[0].responseStart),
        longTaskMs: Math.round(longTaskMs),
        scriptsBeforeLcp: beforeLcp.filter(entry => /\.js$/.test(entry.name)).length,
        modelsBeforeLcp: beforeLcp.filter(entry => /\.glb$/.test(entry.name)).length,
        imagesBeforeLcp: beforeLcp.filter(entry => entry.initiatorType === 'img').length,
        cssBytesBeforeLcp: beforeLcp.filter(entry => /\.css$/.test(entry.name))
          .reduce((total, entry) => total + entry.transferSize, 0),
        fontsBeforeLcp: beforeLcp.filter(entry => /\.woff2$/.test(entry.name)).length,
        jsBytesBeforeLcp: beforeLcp.filter(entry => /\.js$/.test(entry.name))
          .reduce((total, entry) => total + entry.transferSize, 0),
        noOverflow: innerWidth === document.documentElement.scrollWidth,
      };
    });
    assert(sample.lcp > 0 && sample.noOverflow);
    return sample;
  } finally {
    await context.close();
  }
}

const servers = [];
try {
  for (const [i, build] of builds.entries()) {
    const port = 4271 + i;
    const server = await preview({
      configFile: false, appType: 'mpa', build: { outDir: build },
      plugins: [compressBuild(build)],
      preview: { host: '127.0.0.1', port, strictPort: true },
    });
    servers.push(server);
  }
  for (let run = 1; run <= 3; run++) {
    const order = [...builds.entries()];
    if (run % 2 === 0) order.reverse();
    for (const [i, build] of order) {
      const sample = await measure('http://127.0.0.1:' + (4271 + i));
      samples.get(build).push(sample.lcp);
      console.log(JSON.stringify({ build, run, reducedMotion, ...sample }));
    }
  }
  for (const [build, values] of samples) {
    console.log(JSON.stringify({ build, medianLcpMs: [...values].sort((a, b) => a - b)[1] }));
  }
} finally {
  await browser.close();
  await Promise.all(servers.map(server => server.close()));
}
