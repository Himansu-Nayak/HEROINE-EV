#!/usr/bin/env node
// Dependency-free Spring Boot jar inspection for HEROINE-EV deployment scripts.
//
// Subcommands:
//   node jar.mjs info <jar>        -> key=value lines (java_major, spring_boot_version,
//                                     has_prod_config, migration_count, migration_max)
//   node jar.mjs migrations <jar>  -> `version<TAB>description` lines, numerically sorted
//   node jar.mjs verify <jar>      -> validates zip structure and reads every entry
//
// Only Node.js built-ins are used so the script runs on the VPS (Node 20+) and on
// GitHub-hosted runners without installing zip tooling.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const SQL_MIGRATION_RE = /^(?:BOOT-INF\/classes\/)?db\/migration\/V(\d+(?:\.\d+)*)__([^/]+)\.sql$/;
const JAVA_MIGRATION_RE = /^(?:BOOT-INF\/classes\/)?db\/migration\/V(\d+(?:_\d+)*)__([^/$]+)\.class$/;

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

function openZip(jarPath) {
  const buffer = fs.readFileSync(jarPath);
  const min = Math.max(0, buffer.length - 65557);
  let eocd = -1;
  for (let i = buffer.length - 22; i >= min; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not a zip archive (end of central directory not found)');

  const entryCount = buffer.readUInt16LE(eocd + 10);
  const centralOffset = buffer.readUInt32LE(eocd + 16);
  if (entryCount === 0xffff || centralOffset === 0xffffffff) {
    throw new Error('zip64 archives are not supported by this reader');
  }

  const entries = new Map();
  let ptr = centralOffset;
  for (let i = 0; i < entryCount; i += 1) {
    if (buffer.readUInt32LE(ptr) !== 0x02014b50) throw new Error('invalid central directory header');
    const method = buffer.readUInt16LE(ptr + 10);
    const compSize = buffer.readUInt32LE(ptr + 20);
    const uncompSize = buffer.readUInt32LE(ptr + 24);
    const nameLen = buffer.readUInt16LE(ptr + 28);
    const extraLen = buffer.readUInt16LE(ptr + 30);
    const commentLen = buffer.readUInt16LE(ptr + 32);
    const localOffset = buffer.readUInt32LE(ptr + 42);
    const name = buffer.toString('utf8', ptr + 46, ptr + 46 + nameLen);
    ptr += 46 + nameLen + extraLen + commentLen;
    if (compSize === 0xffffffff || uncompSize === 0xffffffff || localOffset === 0xffffffff) {
      throw new Error('zip64 entries are not supported by this reader');
    }
    entries.set(name, { method, compSize, uncompSize, localOffset });
  }

  const read = (name) => {
    const entry = entries.get(name);
    if (!entry) return null;
    const lo = entry.localOffset;
    if (buffer.readUInt32LE(lo) !== 0x04034b50) throw new Error(`invalid local header for ${name}`);
    const nameLen = buffer.readUInt16LE(lo + 26);
    const extraLen = buffer.readUInt16LE(lo + 28);
    const start = lo + 30 + nameLen + extraLen;
    const data = buffer.subarray(start, start + entry.compSize);
    let out;
    if (entry.method === 0) out = Buffer.from(data);
    else if (entry.method === 8) out = zlib.inflateRawSync(data);
    else throw new Error(`unsupported compression method ${entry.method} for ${name}`);
    if (out.length !== entry.uncompSize) throw new Error(`size mismatch for ${name}`);
    return out;
  };

  return { names: [...entries.keys()], has: (name) => entries.has(name), read };
}

function versionKey(value) {
  return value.split('.').map((part) => Number.parseInt(part, 10));
}

function compareVersions(a, b) {
  const ka = versionKey(a);
  const kb = versionKey(b);
  for (let i = 0; i < Math.max(ka.length, kb.length); i += 1) {
    const diff = (ka[i] ?? 0) - (kb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function parseMigrationEntry(name) {
  const sqlMatch = SQL_MIGRATION_RE.exec(name);
  if (sqlMatch) {
    return { version: sqlMatch[1], description: sqlMatch[2], kind: 'SQL' };
  }
  const javaMatch = JAVA_MIGRATION_RE.exec(name);
  if (javaMatch) {
    return {
      version: javaMatch[1].replaceAll('_', '.'),
      description: javaMatch[2],
      kind: 'JAVA',
    };
  }
  return null;
}

export function collectMigrationsFromNames(names) {
  const rows = new Map();
  for (const name of names) {
    const parsed = parseMigrationEntry(name);
    if (!parsed) continue;
    if (rows.has(parsed.version)) {
      throw new Error(`duplicate Flyway migration version detected: V${parsed.version}`);
    }
    rows.set(parsed.version, parsed.description);
  }
  return rows;
}

export { compareVersions };

function collectMigrations(zip) {
  return collectMigrationsFromNames(zip.names);
}

function commandInfo(jarPath) {
  const zip = openZip(jarPath);
  const migrations = collectMigrations(zip);
  const sorted = [...migrations.keys()].sort(compareVersions);

  let javaMajor = '';
  for (const name of zip.names) {
    if (name.startsWith('BOOT-INF/classes/') && name.endsWith('.class')) {
      const head = zip.read(name).subarray(0, 8);
      if (head.length === 8 && head.readUInt32BE(0) === 0xcafebabe) {
        javaMajor = String(head.readUInt16BE(6) - 44);
        break;
      }
    }
  }

  let springBoot = '';
  if (zip.has('META-INF/MANIFEST.MF')) {
    const manifest = zip.read('META-INF/MANIFEST.MF').toString('utf8');
    for (const line of manifest.split(/\r?\n/)) {
      if (line.startsWith('Spring-Boot-Version:')) {
        springBoot = line.slice('Spring-Boot-Version:'.length).trim();
        break;
      }
    }
  }

  const lines = [
    `java_major=${javaMajor}`,
    `spring_boot_version=${springBoot}`,
    `has_prod_config=${zip.has('BOOT-INF/classes/application-prod.yml') ? 'true' : 'false'}`,
    `migration_count=${sorted.length}`,
    `migration_max=${sorted.length ? sorted[sorted.length - 1] : ''}`,
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function commandMigrations(jarPath) {
  const zip = openZip(jarPath);
  const migrations = collectMigrations(zip);
  const sorted = [...migrations.keys()].sort(compareVersions);
  const lines = sorted.map((version) => `${version}\t${migrations.get(version)}`);
  if (lines.length > 0) process.stdout.write(`${lines.join('\n')}\n`);
}

function commandVerify(jarPath) {
  const zip = openZip(jarPath);
  for (const name of zip.names) {
    zip.read(name);
  }
  process.stdout.write(`ok entries=${zip.names.length}\n`);
}

function main() {
  const [command, target] = process.argv.slice(2);
  if (!command || !target) fail('usage: jar.mjs <info|migrations|verify> <jar-path>');
  if (!fs.existsSync(target)) fail(`jar not found: ${target}`);
  try {
    if (command === 'info') commandInfo(target);
    else if (command === 'migrations') commandMigrations(target);
    else if (command === 'verify') commandVerify(target);
    else fail(`unknown command: ${command}`);
  } catch (error) {
    fail(`jar inspection failed: ${error.message}`);
  }
}

const isMain = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
