import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { sendTransactionalEmail } from './email-service';
import { emailAddressSchema } from './email-validators';
import { assertDurablePersistenceReady, isPostgresConfigured, withPgTransaction } from './pg-pool';
import { BoundedExpiryStore } from '../util/bounded-expiry-store';

interface OtpChallenge {
  hashHex: string;
  saltHex: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_COOLDOWN_MS = 60 * 1000;
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_REQUESTS = 10;
const EXPECTED_OPERATION_BY_PURPOSE: Record<string, string> = {
  RESERVATION: 'RESERVATION_SUBMIT',
  TEST_RIDE: 'TEST_RIDE_SUBMIT',
};
export const ALLOWED_OTP_PURPOSES = new Set(['LOGIN', 'RESERVATION', 'TEST_RIDE']);

interface OtpGrantRecord {
  jti: string;
  challengeId?: string;
  emailHash: string;
  purpose: string;
  issuedAt: number;
  expiresAt: number;
  consumedAt: number | null;
  consumedByOperation?: string;
}

const MAX_IN_MEMORY_OTP_RECORDS = 5000;
const challenges = new BoundedExpiryStore<OtpChallenge>({ maxEntries: MAX_IN_MEMORY_OTP_RECORDS });
const recipientCooldowns = new BoundedExpiryStore<number>({ maxEntries: MAX_IN_MEMORY_OTP_RECORDS });
const ipRequests = new BoundedExpiryStore<number[]>({ maxEntries: MAX_IN_MEMORY_OTP_RECORDS });
const otpGrants = new BoundedExpiryStore<OtpGrantRecord>({ maxEntries: MAX_IN_MEMORY_OTP_RECORDS });
const runtimeFallbackSecret = randomBytes(32).toString('hex');

function getOtpSecret(): string {
  const configured = process.env.OTP_HASH_SECRET?.trim();
  const isProdRuntime = process.env.NODE_ENV === 'production';
  if (isProdRuntime && (!configured || configured.length < 32)) {
    throw new Error('OTP_HASH_SECRET (min 32 chars) is required in production');
  }
  return configured || runtimeFallbackSecret;
}

function hashEmail(normalizedEmail: string): string {
  return createHash('sha256').update(normalizedEmail).digest('hex');
}

function hashOtp(otp: string, saltHex: string): string {
  return createHmac('sha256', getOtpSecret()).update(`${saltHex}:${otp}`).digest('hex');
}

async function checkIpRateLimit(clientIp: string, now: number): Promise<boolean> {
  if (isPostgresConfigured()) {
    const bucketKey = `otp:ip:${clientIp}`;
    // Single-statement atomic upsert: concurrent requests serialize on the row
    // lock, reset an expired window, and increment only while under the limit.
    return withPgTransaction(async (client) => {
      const res = await client.query<{ request_count: number }>(
        `INSERT INTO rate_limit_buckets (bucket_key, window_start, request_count, updated_at)
         VALUES ($1, $2, 1, $2)
         ON CONFLICT (bucket_key) DO UPDATE
         SET window_start = CASE
               WHEN (EXTRACT(EPOCH FROM ($2::timestamptz - rate_limit_buckets.window_start)) * 1000) >= $3::numeric
               THEN $2
               ELSE rate_limit_buckets.window_start
             END,
             request_count = CASE
               WHEN (EXTRACT(EPOCH FROM ($2::timestamptz - rate_limit_buckets.window_start)) * 1000) >= $3::numeric
               THEN 1
               ELSE rate_limit_buckets.request_count + 1
             END,
             updated_at = $2
         WHERE (EXTRACT(EPOCH FROM ($2::timestamptz - rate_limit_buckets.window_start)) * 1000) >= $3::numeric
            OR rate_limit_buckets.request_count < $4
         RETURNING request_count`,
        [bucketKey, new Date(now).toISOString(), IP_WINDOW_MS, IP_MAX_REQUESTS]
      );
      return (res.rowCount ?? 0) === 1;
    });
  }

  const list = (ipRequests.get(clientIp) || []).filter((ts) => now - ts < IP_WINDOW_MS);
  if (list.length >= IP_MAX_REQUESTS) {
    ipRequests.set(clientIp, list, now + IP_WINDOW_MS);
    return false;
  }
  list.push(now);
  ipRequests.set(clientIp, list, now + IP_WINDOW_MS);
  return true;
}

export function generateSecureOtpCode(): string {
  return String(randomInt(100000, 1000000));
}

export async function issueEmailOtp(params: {
  email: string;
  clientIp: string;
  purpose?: string;
  nowMs?: number;
}): Promise<{
  ok: boolean;
  rateLimited?: boolean;
  cooldownRemainingSec?: number;
  emailConfigured?: boolean;
  persistenceMode: 'postgresql' | 'in-memory-fallback';
  message: string;
}> {
  assertDurablePersistenceReady();
  const mode = isPostgresConfigured() ? 'postgresql' : 'in-memory-fallback';
  const parsed = emailAddressSchema.safeParse(params.email);
  if (!parsed.success) {
    return {
      ok: false,
      persistenceMode: mode,
      message: 'If the email is eligible, a verification code has been sent.',
    };
  }
  const normalizedEmail = parsed.data.toLowerCase();
  const normalizedPurpose = (params.purpose || 'LOGIN').trim().toUpperCase();
  if (!ALLOWED_OTP_PURPOSES.has(normalizedPurpose)) {
    return {
      ok: false,
      persistenceMode: mode,
      message: 'Unsupported OTP verification purpose.',
    };
  }
  const scopeKey = `${normalizedEmail}::${normalizedPurpose}`;
  const now = params.nowMs ?? Date.now();

  if (!(await checkIpRateLimit(params.clientIp, now))) {
    return {
      ok: false,
      rateLimited: true,
      persistenceMode: mode,
      message: 'Too many verification requests. Please try again later.',
    };
  }

  const otpCode = generateSecureOtpCode();
  const saltHex = randomBytes(16).toString('hex');
  const hashHex = hashOtp(otpCode, saltHex);

  if (isPostgresConfigured()) {
    const emailHash = hashEmail(scopeKey);
    const recipientCooldownKey = `otp:cooldown:${hashEmail(normalizedEmail)}`;
    const nowIso = new Date(now).toISOString();
    const expIso = new Date(now + OTP_TTL_MS).toISOString();

    const cooldownResult = await withPgTransaction(async (client) => {
      // Recipient-wide cooldown independent of purpose prevents inbox flooding
      // by rotating purpose strings across requests.
      const globalCd = await client.query<{ window_start: string }>(
        `SELECT window_start FROM rate_limit_buckets WHERE bucket_key = $1 FOR UPDATE`,
        [recipientCooldownKey]
      );
      if (globalCd.rows[0]) {
        const lastGlobal = new Date(globalCd.rows[0].window_start).getTime();
        if (now - lastGlobal < OTP_COOLDOWN_MS) {
          return {
            blocked: true,
            remaining: Math.ceil((OTP_COOLDOWN_MS - (now - lastGlobal)) / 1000),
          };
        }
      }
      await client.query(
        `INSERT INTO rate_limit_buckets (bucket_key, window_start, request_count, updated_at)
         VALUES ($1, $2, 1, $2)
         ON CONFLICT (bucket_key) DO UPDATE SET window_start = $2, request_count = 1, updated_at = $2`,
        [recipientCooldownKey, nowIso]
      );

      const existing = await client.query<{ last_sent_at: string }>(
        'SELECT last_sent_at FROM email_otp_challenges WHERE email_hash = $1 FOR UPDATE',
        [emailHash]
      );
      if (existing.rows[0]) {
        const lastSent = new Date(existing.rows[0].last_sent_at).getTime();
        if (now - lastSent < OTP_COOLDOWN_MS) {
          return {
            blocked: true,
            remaining: Math.ceil((OTP_COOLDOWN_MS - (now - lastSent)) / 1000),
          };
        }
        await client.query(
          `UPDATE email_otp_challenges
           SET otp_hash = $1, salt_hex = $2, attempts = 0, max_attempts = $3, last_sent_at = $4, expires_at = $5, consumed_at = NULL
           WHERE email_hash = $6`,
          [hashHex, saltHex, OTP_MAX_ATTEMPTS, nowIso, expIso, emailHash]
        );
      } else {
        await client.query(
          `INSERT INTO email_otp_challenges
            (id, email_hash, otp_hash, salt_hex, attempts, max_attempts, last_sent_at, expires_at, consumed_at, created_at)
           VALUES ($1, $2, $3, $4, 0, $5, $6, $7, NULL, $6)`,
          [randomUUID(), emailHash, hashHex, saltHex, OTP_MAX_ATTEMPTS, nowIso, expIso]
        );
      }
      return { blocked: false, remaining: 0 };
    });

    if (cooldownResult.blocked) {
      return {
        ok: false,
        rateLimited: true,
        cooldownRemainingSec: cooldownResult.remaining,
        persistenceMode: 'postgresql',
        message: 'Please wait before requesting another verification code.',
      };
    }
  } else {
    const lastRecipientSent = recipientCooldowns.get(normalizedEmail);
    if (lastRecipientSent !== undefined && now - lastRecipientSent < OTP_COOLDOWN_MS) {
      const remaining = Math.ceil((OTP_COOLDOWN_MS - (now - lastRecipientSent)) / 1000);
      return {
        ok: false,
        rateLimited: true,
        cooldownRemainingSec: remaining,
        persistenceMode: 'in-memory-fallback',
        message: 'Please wait before requesting another verification code.',
      };
    }
    const existing = challenges.get(scopeKey);
    if (existing && now - existing.lastSentAt < OTP_COOLDOWN_MS) {
      const remaining = Math.ceil((OTP_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return {
        ok: false,
        rateLimited: true,
        cooldownRemainingSec: remaining,
        persistenceMode: 'in-memory-fallback',
        message: 'Please wait before requesting another verification code.',
      };
    }
    recipientCooldowns.set(normalizedEmail, now, now + OTP_COOLDOWN_MS);
    challenges.set(
      scopeKey,
      {
        hashHex,
        saltHex,
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
        lastSentAt: now,
      },
      now + OTP_TTL_MS
    );
  }

  const delivery = await sendTransactionalEmail({
    templateId: 'email-verification-otp',
    to: normalizedEmail,
    data: {
      otpCode,
      ttlMinutes: 10,
    },
  });

  return {
    ok: delivery.ok,
    emailConfigured: delivery.configured,
    persistenceMode: mode,
    message: 'If the email is eligible, a verification code has been sent.',
  };
}

export async function verifyEmailOtp(params: {
  email: string;
  otpCode: string;
  purpose?: string;
  nowMs?: number;
}): Promise<{ ok: boolean; challengeId?: string; reason?: 'INVALID_OR_EXPIRED' | 'MAX_ATTEMPTS' }> {
  assertDurablePersistenceReady();
  const parsed = emailAddressSchema.safeParse(params.email);
  if (!parsed.success || !/^\d{6}$/.test(params.otpCode.trim())) {
    return { ok: false, reason: 'INVALID_OR_EXPIRED' };
  }

  const normalizedEmail = parsed.data.toLowerCase();
  const normalizedPurpose = (params.purpose || 'LOGIN').trim().toUpperCase();
  if (!ALLOWED_OTP_PURPOSES.has(normalizedPurpose)) {
    return { ok: false, reason: 'INVALID_OR_EXPIRED' };
  }
  const scopeKey = `${normalizedEmail}::${normalizedPurpose}`;
  const now = params.nowMs ?? Date.now();

  if (isPostgresConfigured()) {
    const emailHash = hashEmail(scopeKey);
    return withPgTransaction(async (client) => {
      const res = await client.query<{
        id: string;
        otp_hash: string;
        salt_hex: string;
        attempts: number;
        max_attempts: number;
        expires_at: string;
        consumed_at: string | null;
      }>(
        `SELECT id, otp_hash, salt_hex, attempts, max_attempts, expires_at, consumed_at
         FROM email_otp_challenges
         WHERE email_hash = $1
         FOR UPDATE`,
        [emailHash]
      );

      const row = res.rows[0];
      if (!row || row.consumed_at !== null || now > new Date(row.expires_at).getTime()) {
        return { ok: false, reason: 'INVALID_OR_EXPIRED' };
      }

      if (row.attempts >= row.max_attempts) {
        return { ok: false, reason: 'MAX_ATTEMPTS' };
      }

      const candidateHex = hashOtp(params.otpCode.trim(), row.salt_hex);
      const match = timingSafeEqual(
        Buffer.from(candidateHex, 'hex'),
        Buffer.from(row.otp_hash, 'hex')
      );

      if (!match) {
        const nextAttempts = row.attempts + 1;
        await client.query('UPDATE email_otp_challenges SET attempts = $1 WHERE id = $2', [
          nextAttempts,
          row.id,
        ]);
        if (nextAttempts >= row.max_attempts) {
          return { ok: false, reason: 'MAX_ATTEMPTS' };
        }
        return { ok: false, reason: 'INVALID_OR_EXPIRED' };
      }

      await client.query(
        'UPDATE email_otp_challenges SET attempts = attempts + 1, consumed_at = $1 WHERE id = $2',
        [new Date(now).toISOString(), row.id]
      );
      return { ok: true, challengeId: row.id };
    });
  }

  const challenge = challenges.get(scopeKey);
  if (!challenge || now > challenge.expiresAt) {
    if (challenge && now > challenge.expiresAt) challenges.delete(scopeKey);
    return { ok: false, reason: 'INVALID_OR_EXPIRED' };
  }

  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    challenges.delete(scopeKey);
    return { ok: false, reason: 'MAX_ATTEMPTS' };
  }

  challenge.attempts += 1;
  const candidateHex = hashOtp(params.otpCode.trim(), challenge.saltHex);
  const match = timingSafeEqual(Buffer.from(candidateHex, 'hex'), Buffer.from(challenge.hashHex, 'hex'));

  if (!match) {
    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      challenges.delete(scopeKey);
      return { ok: false, reason: 'MAX_ATTEMPTS' };
    }
    return { ok: false, reason: 'INVALID_OR_EXPIRED' };
  }

  challenges.delete(scopeKey);
  return { ok: true };
}

export function issueOtpVerificationToken(params: {
  email: string;
  purpose: string;
  challengeId?: string;
  jti?: string;
  ttlMs?: number;
  nowMs?: number;
}): string {
  const now = params.nowMs ?? Date.now();
  const ttlMs = params.ttlMs ?? 15 * 60 * 1000;
  const jti = params.jti ?? randomUUID();
  const normalizedEmail = params.email.trim().toLowerCase();
  const normalizedPurpose = params.purpose.trim().toUpperCase();
  const expiresAt = now + ttlMs;

  otpGrants.set(jti, {
    jti,
    challengeId: params.challengeId,
    emailHash: hashEmail(normalizedEmail),
    purpose: normalizedPurpose,
    issuedAt: now,
    expiresAt,
    consumedAt: null,
  }, expiresAt);

  const payload = Buffer.from(
    JSON.stringify({
      jti,
      challengeId: params.challengeId,
      email: normalizedEmail,
      purpose: normalizedPurpose,
      iat: now,
      exp: expiresAt,
    }),
    'utf8'
  ).toString('base64url');
  const sig = createHmac('sha256', getOtpSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export async function issueDurableOtpVerificationToken(params: {
  email: string;
  purpose: string;
  challengeId?: string;
  ttlMs?: number;
  nowMs?: number;
}): Promise<string> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();
  const ttlMs = params.ttlMs ?? 15 * 60 * 1000;
  const jti = randomUUID();
  const token = issueOtpVerificationToken({ ...params, jti, ttlMs, nowMs: now });

  if (isPostgresConfigured()) {
    const emailHash = hashEmail(params.email.trim().toLowerCase());
    const normalizedPurpose = params.purpose.trim().toUpperCase();
    await withPgTransaction(async (client) => {
      await client.query(
        `INSERT INTO otp_verification_grants
          (jti, challenge_id, email_hash, purpose, issued_at, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          jti,
          params.challengeId ?? null,
          emailHash,
          normalizedPurpose,
          new Date(now).toISOString(),
          new Date(now + ttlMs).toISOString(),
        ]
      );
    });
  }

  return token;
}

export function verifyOtpVerificationToken(params: {
  token: string;
  email: string;
  purpose: string;
  nowMs?: number;
}): { valid: boolean; jti?: string; challengeId?: string; reason?: string } {
  const parts = (params.token || '').split('.');
  if (parts.length !== 2) return { valid: false, reason: 'Malformed verification token' };
  const [payload, sig] = parts;
  const expectedSig = createHmac('sha256', getOtpSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { valid: false, reason: 'Invalid verification token signature' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      jti?: string;
      challengeId?: string;
      email?: string;
      purpose?: string;
      iat?: number;
      exp?: number;
    };
    const now = params.nowMs ?? Date.now();
    if (!parsed.jti || !parsed.exp || now > parsed.exp) {
      return { valid: false, reason: 'Verification token expired or missing grant ID' };
    }
    if (parsed.email !== params.email.trim().toLowerCase()) {
      return { valid: false, reason: 'Verification token email mismatch' };
    }
    if (parsed.purpose !== params.purpose.trim().toUpperCase()) {
      return { valid: false, reason: 'Verification token purpose mismatch' };
    }
    return { valid: true, jti: parsed.jti, challengeId: parsed.challengeId };
  } catch {
    return { valid: false, reason: 'Invalid verification token payload' };
  }
}

export async function consumeOtpVerificationToken(params: {
  token: string;
  email: string;
  purpose: string;
  operation: string;
  nowMs?: number;
}): Promise<{ valid: boolean; jti?: string; reason?: string }> {
  assertDurablePersistenceReady();
  const operation = (params.operation || '').trim();
  if (!operation || operation.length > 128) {
    return { valid: false, reason: 'Invalid verification grant operation' };
  }
  if (!params.email || !params.purpose || !params.token) {
    return { valid: false, reason: 'Verification grant email, purpose, and token are required' };
  }
  const normalizedPurpose = params.purpose.trim().toUpperCase();
  const expectedOperation = EXPECTED_OPERATION_BY_PURPOSE[normalizedPurpose];
  if (expectedOperation && expectedOperation !== operation) {
    return {
      valid: false,
      reason: `Verification grant operation mismatch for purpose ${normalizedPurpose}`,
    };
  }
  const check = verifyOtpVerificationToken(params);
  if (!check.valid || !check.jti) {
    return { valid: false, reason: check.reason || 'Invalid verification token' };
  }

  const now = params.nowMs ?? Date.now();
  const emailHash = hashEmail(params.email.trim().toLowerCase());

  if (isPostgresConfigured()) {
    return withPgTransaction(async (client) => {
      const res = await client.query<{ jti: string }>(
        `UPDATE otp_verification_grants
         SET consumed_at = $1, consumed_by_operation = $2
         WHERE jti = $3
           AND email_hash = $4
           AND purpose = $5
           AND consumed_at IS NULL
           AND expires_at > $1
         RETURNING jti`,
        [new Date(now).toISOString(), operation, check.jti, emailHash, normalizedPurpose]
      );
      if (res.rowCount === 0) {
        return { valid: false, reason: 'Verification grant already consumed, unknown, or expired' };
      }
      return { valid: true, jti: check.jti };
    });
  }

  const grant = otpGrants.get(check.jti);
  if (!grant) {
    return { valid: false, reason: 'Verification grant not found (possibly invalidated by restart)' };
  }
  if (grant.consumedAt !== null) {
    return { valid: false, reason: 'Verification grant already consumed' };
  }
  if (now > grant.expiresAt || grant.emailHash !== emailHash || grant.purpose !== normalizedPurpose) {
    return { valid: false, reason: 'Verification grant expired or mismatched' };
  }
  grant.consumedAt = now;
  grant.consumedByOperation = operation;
  return { valid: true, jti: check.jti };
}

export function clearOtpStoreForTest() {
  challenges.clear();
  recipientCooldowns.clear();
  ipRequests.clear();
  otpGrants.clear();
}
