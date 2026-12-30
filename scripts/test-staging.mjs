// Only synthetic text in a disposable directory. Never edit the real manifest.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const dir = mkdtempSync(join(tmpdir(), 'bioverse-fixture-'));
try {
  const script = resolve('scripts/check-staging-assets.mjs');
  const asset = {path:'public/test.txt', sha256:createHash('sha256').update('fixture').digest('hex')};
  const verify = (status, allowedAssets, expected) => {
    writeFileSync(join(dir,'staging-assets.json'),JSON.stringify({status,allowedAssets}));
    assert.equal(spawnSync(process.execPath,[script],{cwd:dir}).status,expected);
  };
  mkdirSync(join(dir,'public'));
  verify('blocked',[],1);
  verify('cleared',[],1);
  verify('cleared',[asset],1);
  writeFileSync(join(dir,asset.path),'fixture');
  verify('cleared',[asset],0);
  verify('cleared',[asset,asset],1);
  writeFileSync(join(dir,asset.path),'changed');
  verify('cleared',[asset],1);
  writeFileSync(join(dir,asset.path),'fixture');
  writeFileSync(join(dir,'public','other.txt'),'unapproved');
  verify('cleared',[asset],1);
  console.log('Seven synthetic staging checks passed.');
} finally { rmSync(dir,{recursive:true,force:true}); }
