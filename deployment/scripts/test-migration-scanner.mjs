#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  collectMigrationsFromNames,
  compareVersions,
  parseMigrationEntry,
} from './lib/jar.mjs';

// 1. SQL & Java migration entry parsing
assert.deepEqual(
  parseMigrationEntry('BOOT-INF/classes/db/migration/V17__phase57_1_serialized_vehicle_inventory.sql'),
  { version: '17', description: 'phase57_1_serialized_vehicle_inventory', kind: 'SQL' }
);
assert.deepEqual(
  parseMigrationEntry('BOOT-INF/classes/db/migration/V17_1__SerializedHistoryImmutabilityTriggers.class'),
  { version: '17.1', description: 'SerializedHistoryImmutabilityTriggers', kind: 'JAVA' }
);

// 2. Rejects nested classes, unrelated packages, and non-migration files
assert.equal(
  parseMigrationEntry('BOOT-INF/classes/db/migration/V17_1__SerializedHistoryImmutabilityTriggers$1.class'),
  null
);
assert.equal(
  parseMigrationEntry('BOOT-INF/classes/com/heroine/ev/HeroineEvApplication.class'),
  null
);
assert.equal(
  parseMigrationEntry('BOOT-INF/classes/db/migration/R__repeatable_view.sql'),
  null
);
assert.equal(
  parseMigrationEntry('test-classes/db/migration/V99__test_only.class'),
  null
);

// 3. Coexistence & numeric sorting (17, 17.1, 18)
const collected = collectMigrationsFromNames([
  'BOOT-INF/classes/db/migration/V18__phase57_1_4_component_events_and_current_state.sql',
  'BOOT-INF/classes/db/migration/V17_1__SerializedHistoryImmutabilityTriggers.class',
  'BOOT-INF/classes/db/migration/V17__phase57_1_serialized_vehicle_inventory.sql',
  'BOOT-INF/classes/db/migration/V2__create_customer_tables.sql',
  'BOOT-INF/classes/db/migration/V1__create_foundation_tables.sql',
  'BOOT-INF/classes/db/migration/V17_1__SerializedHistoryImmutabilityTriggers$Helper.class',
]);
const sorted = [...collected.keys()].sort(compareVersions);
assert.deepEqual(sorted, ['1', '2', '17', '17.1', '18']);
assert.equal(collected.get('17.1'), 'SerializedHistoryImmutabilityTriggers');

// 4. Duplicate-version rejection
assert.throws(
  () =>
    collectMigrationsFromNames([
      'BOOT-INF/classes/db/migration/V17__phase57_1_serialized_vehicle_inventory.sql',
      'BOOT-INF/classes/db/migration/V17__DuplicateJava.class',
    ]),
  /duplicate Flyway migration version detected: V17/
);

// 5. Optional real-JAR verification when JAR_PATH is passed (used in CI)
const jarPath = process.argv[2] || process.env.HEROINE_TEST_JAR || '';
if (jarPath) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const jarScript = path.join(__dirname, 'lib', 'jar.mjs');
  const out = execFileSync(process.execPath, [jarScript, 'migrations', jarPath], { encoding: 'utf8' });
  const lines = out.trim().split(/\r?\n/).filter(Boolean);
  const versions = lines.map((line) => line.split('\t')[0]);
  for (let i = 1; i <= 18; i += 1) {
    assert.ok(versions.includes(String(i)), `Expected V${i} in built JAR migrations`);
  }
  const v171Count = versions.filter((v) => v === '17.1').length;
  assert.equal(v171Count, 1, `Expected V17.1 exactly once, got ${v171Count}`);
  const v171Line = lines.find((line) => line.startsWith('17.1\t'));
  assert.equal(v171Line, '17.1\tSerializedHistoryImmutabilityTriggers');
}

console.log('test-migration-scanner: ALL PASSED');
