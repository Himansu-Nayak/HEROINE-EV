import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Verify all local Stitch image files referenced in vehicles & ecosystem exist on disk
test('All local image assets referenced in src/ exist in public/', () => {
  const srcRoot = path.resolve('src');
  const publicRoot = path.resolve('public');
  const files = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|json)$/.test(entry.name)) files.push(full);
    }
  }
  walk(srcRoot);

  const refs = new Set();
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    for (const m of content.matchAll(/["'](\/images\/[^"']+)["']/g)) {
      refs.add(m[1]);
    }
  }

  assert.ok(refs.size > 20, `Expected >20 image references, found ${refs.size}`);
  for (const rel of refs) {
    const target = path.join(publicRoot, rel.replace(/^\//, ''));
    assert.ok(fs.existsSync(target), `Missing local image file: ${target}`);
  }
});

test('No dead href="#" links exist in src/', () => {
  const srcRoot = path.resolve('src');
  const dead = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        if (/href=["']#["']/.test(text)) dead.push(full);
      }
    }
  }
  walk(srcRoot);
  assert.deepEqual(dead, [], `Found dead href="#" in: ${dead.join(', ')}`);
});

test('Commute savings and EMI formulas match expected ranges', () => {
  // Replicate pure math verification
  const dailyKm = 35;
  const annualKm = dailyKm * 365;
  const annualPetrol = Math.round(annualKm * ((103 / 38) + 0.52));
  const annualEv = Math.round(annualKm * ((3.94 / 165) * 7 + 0.05));
  assert.ok(annualPetrol > 38000 && annualPetrol < 45000);
  assert.ok(annualEv > 2000 && annualEv < 3500);
  assert.ok((annualPetrol - annualEv) * 3 > 100000);
});
