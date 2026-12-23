import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('PR #1 remediation enforces platform admin role, atomic session touch, and prod default profile', () => {
  const adminCtrl = fs.readFileSync(
    path.resolve('backend/src/main/java/com/heroine/ev/admin/AdminController.java'),
    'utf8'
  );
  const sessionRepo = fs.readFileSync(
    path.resolve('backend/src/main/java/com/heroine/ev/identity/AuthSessionRepository.java'),
    'utf8'
  );
  const sessionResolver = fs.readFileSync(
    path.resolve('backend/src/main/java/com/heroine/ev/common/security/SessionResolverService.java'),
    'utf8'
  );
  const appYml = fs.readFileSync(
    path.resolve('backend/src/main/resources/application.yml'),
    'utf8'
  );

  assert.match(adminCtrl, /hasAnyRole\('OWNER','ADMIN','SUPER_ADMIN'\)/);
  assert.match(sessionRepo, /touchLastUsedIfActive/);
  assert.match(sessionResolver, /touchLastUsedIfActive/);
  assert.match(appYml, /\$\{SPRING_PROFILES_ACTIVE:prod\}/);
});

test('PR #1 remediation secures AuthService, TestRideService, ProdEmailService, and WebhookController', () => {
  const authSvc = fs.readFileSync(
    path.resolve('backend/src/main/java/com/heroine/ev/identity/AuthService.java'),
    'utf8'
  );
  const rideSvc = fs.readFileSync(
    path.resolve('backend/src/main/java/com/heroine/ev/testride/TestRideService.java'),
    'utf8'
  );
  const prodEmail = fs.readFileSync(
    path.resolve('backend/src/main/java/com/heroine/ev/notification/ProdEmailService.java'),
    'utf8'
  );
  const webhookCtrl = fs.readFileSync(
    path.resolve('backend/src/main/java/com/heroine/ev/notification/NotificationWebhookController.java'),
    'utf8'
  );

  assert.match(authSvc, /LOGIN_DENIED_STATUS[\s\S]*LOGIN_FAILED/);
  assert.match(authSvc, /invalidateAllUnusedForUser/);
  assert.match(authSvc, /WELCOME_EMAIL/);
  assert.match(rideSvc, /HexFormat/);
  assert.match(rideSvc, /pass-lookup:/);
  assert.match(prodEmail, /notificationEventService\.queue/);
  assert.match(webhookCtrl, /ignored_channel_mismatch/);
});

test('PR #1 frontend ?token= parsing, history scrubbing, and settings auth refresh are wired', () => {
  const verifySrc = fs.readFileSync(
    path.resolve('src/app/(dashboard)/account/verify-email/page.tsx'),
    'utf8'
  );
  const resetSrc = fs.readFileSync(
    path.resolve('src/app/(dashboard)/account/reset-password/page.tsx'),
    'utf8'
  );
  const settingsSrc = fs.readFileSync(
    path.resolve('src/app/(dashboard)/account/settings/page.tsx'),
    'utf8'
  );

  assert.match(verifySrc, /useSearchParams/);
  assert.match(verifySrc, /window\.history\.replaceState/);
  assert.match(resetSrc, /useSearchParams/);
  assert.match(resetSrc, /window\.history\.replaceState/);
  assert.match(settingsSrc, /logoutAllSessions\(\);\s*await refreshUser\(\)/);
});
