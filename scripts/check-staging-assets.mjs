import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

function blocked(reason) {
  throw new Error('Public build blocked: ' + reason);
}

// Never use a partial allowlist as a Vite copy filter. A change at the same
// path must not inherit approval. Distribution remains a separate human gate.
const manifest = JSON.parse(readFileSync('staging-assets.json', 'utf8'));
if (manifest.status !== 'cleared' || !Array.isArray(manifest.allowedAssets) || !manifest.allowedAssets.length)
  blocked('anatomical asset clearance is incomplete.');
const approved = new Map();
for (const entry of manifest.allowedAssets) {
  if (typeof entry?.path !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256) || approved.has(entry.path))
    blocked('invalid approval record.');
  approved.set(entry.path, entry.sha256);
}
function checkDirectory(directory) {
  if (lstatSync(directory).isSymbolicLink()) blocked('symbolic link in asset tree.');
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) checkDirectory(path);
    else {
      const key = path.replaceAll('\\', '/');
      if (!entry.isFile() || !approved.has(key)) blocked('unlisted file or link.');
      if (createHash('sha256').update(readFileSync(path)).digest('hex') !== approved.get(key))
        blocked('content changed after review.');
      approved.delete(key);
    }
  }
}
checkDirectory('public');
if (approved.size) blocked('approved file missing.');
