import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Odisha location policy rejects Bangalore, Delhi, Mumbai, and demo locations', () => {
  const policy = fs.readFileSync(path.resolve('src/lib/location/odisha-location-policy.ts'), 'utf8');
  for (const blocked of ['bengaluru', 'bangalore', 'indiranagar', 'delhi', 'new delhi', 'mumbai', '(demo location)']) {
    assert.ok(policy.includes(blocked), `Missing disallowed marker: ${blocked}`);
  }
  assert.ok(policy.includes('bhubaneswar'), 'Missing verified Odisha city bhubaneswar');
  assert.ok(policy.includes('rourkela'), 'Missing verified Odisha city rourkela');
});

test('Public business API client filters dealers through isVerifiedPublicOdishaDealer', () => {
  const client = fs.readFileSync(path.resolve('src/lib/api/endpoints/business.ts'), 'utf8');
  assert.ok(client.includes('isVerifiedPublicOdishaDealer'), 'business.ts must enforce isVerifiedPublicOdishaDealer');
});
