import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import Module from 'node:module';
import ts from 'typescript';

process.env.NODE_PATH = path.resolve('node_modules');
Module._initPaths();
const require = createRequire(import.meta.url);
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-release-test-'));
const compiledFile = path.join(tmpRoot, 'route.js');

const source = fs.readFileSync(path.resolve('src/app/api/release/route.ts'), 'utf8');
const transpiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
    moduleResolution: ts.ModuleResolutionKind.Node10,
  },
});
fs.writeFileSync(compiledFile, transpiled.outputText, 'utf8');

const releaseRoute = require(compiledFile);

test('GET /api/release reads co-located ../release.json and sets Cache-Control: no-store', async () => {
  const releaseDir = fs.mkdtempSync(path.join(tmpRoot, 'rel-'));
  const frontendDir = path.join(releaseDir, 'frontend');
  fs.mkdirSync(frontendDir, { recursive: true });
  fs.writeFileSync(
    path.join(releaseDir, 'release.json'),
    JSON.stringify({
      sha: '8b2532b7968596e30709e55aad4c3813f4bff553',
      short_sha: '8b2532b79685',
      release_id: '20261222T120000Z-8b2532b79685',
    }),
    'utf8'
  );

  const origCwd = process.cwd();
  const origSha = process.env.HEROINE_RELEASE_SHA;
  const origId = process.env.HEROINE_RELEASE_ID;
  try {
    process.chdir(frontendDir);
    delete process.env.HEROINE_RELEASE_SHA;
    delete process.env.HEROINE_RELEASE_ID;

    const res = await releaseRoute.GET();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.service, 'heroine-ev-frontend');
    assert.equal(json.sha, '8b2532b7968596e30709e55aad4c3813f4bff553');
    assert.equal(json.shortSha, '8b2532b79685');
    assert.equal(json.releaseId, '20261222T120000Z-8b2532b79685');
  } finally {
    process.chdir(origCwd);
    if (origSha !== undefined) process.env.HEROINE_RELEASE_SHA = origSha;
    if (origId !== undefined) process.env.HEROINE_RELEASE_ID = origId;
  }
});

test('GET /api/release ignores unrelated release.json and reports untagged when metadata & env are absent', async () => {
  const isolatedFrontendDir = fs.mkdtempSync(path.join(tmpRoot, 'isolated-fe-'));
  const unrelatedDir = fs.mkdtempSync(path.join(tmpRoot, 'unrelated-'));
  fs.writeFileSync(
    path.join(unrelatedDir, 'release.json'),
    JSON.stringify({
      sha: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
      short_sha: 'deadbeefdead',
      release_id: 'stale-unrelated',
    }),
    'utf8'
  );

  const origCwd = process.cwd();
  const origSha = process.env.HEROINE_RELEASE_SHA;
  const origId = process.env.HEROINE_RELEASE_ID;
  try {
    process.chdir(isolatedFrontendDir);
    delete process.env.HEROINE_RELEASE_SHA;
    delete process.env.HEROINE_RELEASE_ID;

    const res = await releaseRoute.GET();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const json = await res.json();
    assert.equal(json.sha, 'untagged');
    assert.equal(json.shortSha, 'untagged');
    assert.equal(json.releaseId, null);
  } finally {
    process.chdir(origCwd);
    if (origSha !== undefined) process.env.HEROINE_RELEASE_SHA = origSha;
    if (origId !== undefined) process.env.HEROINE_RELEASE_ID = origId;
  }
});
