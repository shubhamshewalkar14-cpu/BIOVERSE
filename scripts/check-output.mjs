// Check Vite's actual output, in addition to the input allowlist. Nothing is uploaded.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const manifest = JSON.parse(readFileSync('staging-assets.json', 'utf8'));
const expected = new Map(manifest.allowedAssets.map(r => [r.path.slice('public/'.length), r.sha256]));
const assets = expected.size;
let files = 0, bytes = 0;
function review(dir) {
  assert(!lstatSync(dir).isSymbolicLink(), 'Output directory link');
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) { review(file); continue; }
    assert(entry.isFile(), 'Output link or special file');
    const key = file.replaceAll('\\', '/').slice('dist/'.length);
    const data = readFileSync(file);
    files++;
    bytes += data.length;
    if (expected.has(key)) {
      assert.equal(createHash('sha256').update(data).digest('hex'), expected.get(key), 'Asset mismatch');
      expected.delete(key);
    } else {
      assert(key === 'index.html' || /^assets\/[a-zA-Z0-9._-]+\.(js|css|woff2)$/.test(key), 'Unexpected build artifact');
      if (key.endsWith('.woff2')) {
        assert.equal(data.toString('ascii', 0, 4), 'wOF2');
      } else {
        const text = new TextDecoder('utf8', {fatal:true}).decode(data);
        assert(!/\/models\/(?:z-|hra-brain-)|zCatalog|zOverview|data:(?:model\/|application\/octet-stream;).*?base64,Z2xURg/i.test(text), 'Unexpected anatomy reference');
      }
    }
  }
}
review('dist');
assert.equal(expected.size, 0, 'Missing approved assets or credits');
console.log('Release output:', files, 'files,', bytes, 'bytes;', assets, 'manifest entries exact.');
