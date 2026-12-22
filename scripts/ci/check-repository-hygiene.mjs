#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const trackedFiles = execFileSync('git', ['ls-files', '-z'], {
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
})
  .split('\0')
  .filter(Boolean);

const allowedEnvExample = /(?:^|\/)\.env\.example(?:\..+)?$/i;

const prohibitedPathRules = [
  {
    name: 'tracked environment file (only .env.example variants are allowed)',
    matches: (file) => /(?:^|\/)\.env(?:\..+)?$/i.test(file) && !allowedEnvExample.test(file),
  },
  {
    name: 'database dump or database file',
    matches: (file) => /\.(?:dump|sql\.gz|sqlite3?|db)$/i.test(file),
  },
  {
    name: 'private key or certificate bundle',
    matches: (file) => /\.(?:pem|key|p12|pfx|jks|keystore)$/i.test(file),
  },
  {
    name: 'SSH key material',
    matches: (file) => /(?:^|\/)id_(?:rsa|dsa|ecdsa|ed25519)(?:\.pub)?$/i.test(file),
  },
  {
    name: 'dependency or build output',
    matches: (file) =>
      /^(?:node_modules|\.next|backend\/target)\//i.test(file) ||
      /(?:^|\/)(?:tsconfig\.tsbuildinfo|next-env\.d\.ts)$/i.test(file),
  },
  {
    name: 'generated CI or QA report artifact',
    matches: (file) => /^(?:ci-reports|playwright-report|test-results)\//i.test(file),
  },
];

// High-confidence credential formats only. Synthetic test placeholders use short
// or underscore-delimited names that do not match these patterns.
const secretPatterns = [
  { name: 'private-key-block', pattern: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  {
    name: 'github-token',
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,})\b/,
  },
  { name: 'aws-access-key-id', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'stripe-live-secret-key', pattern: /\bsk_live_[A-Za-z0-9]{10,}\b/ },
  { name: 'razorpay-live-key', pattern: /\brzp_live_[A-Za-z0-9]{10,}\b/ },
  { name: 'resend-api-key', pattern: /\bre_[A-Za-z0-9]{24,}\b/ },
  { name: 'webhook-signing-secret', pattern: /\bwhsec_[A-Za-z0-9]{24,}\b/ },
  { name: 'slack-token', pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
];

const binaryExtensions = new Set([
  '.avif', '.eot', '.gif', '.gz', '.ico', '.jpeg', '.jpg', '.mov', '.mp4',
  '.pdf', '.png', '.pptx', '.ttf', '.webp', '.woff', '.woff2', '.zip',
]);

const violations = [];

for (const file of trackedFiles) {
  for (const rule of prohibitedPathRules) {
    if (rule.matches(file)) {
      violations.push(`${rule.name}: ${file}`);
    }
  }
}

let scannedTextFiles = 0;

for (const file of trackedFiles) {
  if (binaryExtensions.has(path.extname(file).toLowerCase())) {
    continue;
  }

  const absolutePath = path.resolve(file);
  let buffer;
  try {
    const stat = fs.lstatSync(absolutePath);
    if (!stat.isFile() || stat.size > 5 * 1024 * 1024) {
      continue;
    }
    buffer = fs.readFileSync(absolutePath);
  } catch (error) {
    violations.push(`unable to inspect tracked file ${file}: ${error.code ?? 'unknown error'}`);
    continue;
  }

  if (buffer.includes(0)) {
    continue;
  }

  scannedTextFiles += 1;
  const lines = buffer.toString('utf8').split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    for (const secret of secretPatterns) {
      if (secret.pattern.test(lines[index])) {
        violations.push(`${secret.name} pattern at ${file}:${index + 1}`);
      }
    }
  }
}

if (violations.length > 0) {
  console.error(`Repository hygiene failed with ${violations.length} violation(s):`);
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}

console.log(
  `Repository hygiene passed: ${trackedFiles.length} tracked files checked, ` +
    `${scannedTextFiles} text files scanned, 0 prohibited paths, 0 secret-pattern matches.`
);
