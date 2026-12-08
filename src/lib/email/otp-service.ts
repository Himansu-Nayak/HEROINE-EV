import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { sendTransactionalEmail } from './email-service';
import { emailAddressSchema } from './email-validators';
import { assertDurablePersistenceReady, isPostgresConfigured, withPgTransaction } from './pg-pool';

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

const challenges = new Map<string, OtpChallenge>();
const ipRequests = new Map<string, number[]>();
const runtimeFallbackSecret = randomBytes(32).toString('hex');

function getOtpSecret(): string {
  return process.env.OTP_HASH_SECRET?.trim() || runtimeFallbackSecret;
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
    return withPgTransaction(async (client) => {
      const res = await client.query<{ window_start: string; request_count: number }>(
        'SELECT window_start, request_count FROM rate_limit_buckets WHERE bucket_key = $1 FOR UPDATE',
        [bucketKey]
      );
      const nowIso = new Date(now).toISOString();
      if (!res.rows[0]) {
        await client.query(
          'INSERT INTO rate_limit_buckets (bucket_key, window_start, request_count, updated_at) VALUES ($1, $2, 1, $2)',
          [bucketKey, nowIso]
        );
        return true;
      }
      const winStart = new Date(res.rows[0].window_start).getTime();
      if (now - winStart >= IP_WINDOW_MS) {
        await client.query(
          'UPDATE rate_limit_buckets SET window_start = $1, request_count = 1, updated_at = $1 WHERE bucket_key = $2',
          [nowIso, bucketKey]
        );
        return true;
      }
      if (res.rows[0].request_count >= IP_MAX_REQUESTS) {
        return false;
      }
      await client.query(
        'UPDATE rate_limit_buckets SET request_count = request_count + 1, updated_at = $1 WHERE bucket_key = $2',
        [nowIso, bucketKey]
      );
      return true;
    });
  }

  const list = (ipRequests.get(clientIp) || []).filter((ts) => now - ts < IP_WINDOW_MS);
  if (list.length >= IP_MAX_REQUESTS) {
    ipRequests.set(clientIp, list);
    return false;
  }
  list.push(now);
  ipRequests.set(clientIp, list);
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
  const normalizedPurpose = (params.purpose || 'GENERAL').trim().toUpperCase();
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
    const nowIso = new Date(now).toISOString();
    const expIso = new Date(now + OTP_TTL_MS).toISOString();

    const cooldownResult = await withPgTransaction(async (client) => {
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
    challenges.set(scopeKey, {
      hashHex,
      saltHex,
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
      lastSentAt: now,
    });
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
}): Promise<{ ok: boolean; reason?: 'INVALID_OR_EXPIRED' | 'MAX_ATTEMPTS' }> {
  assertDurablePersistenceReady();
  const parsed = emailAddressSchema.safeParse(params.email);
  if (!parsed.success || !/^\d{6}$/.test(params.otpCode.trim())) {
    return { ok: false, reason: 'INVALID_OR_EXPIRED' };
  }

  const normalizedEmail = parsed.data.toLowerCase();
  const normalizedPurpose = (params.purpose || 'GENERAL').trim().toUpperCase();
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
      return { ok: true };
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
  ttlMs?: number;
  nowMs?: number;
}): string {
  const now = params.nowMs ?? Date.now();
  const payload = Buffer.from(
    JSON.stringify({
      email: params.email.trim().toLowerCase(),
      purpose: params.purpose.trim().toUpperCase(),
      exp: now + (params.ttlMs ?? 15 * 60 * 1000),
    }),
    'utf8'
  ).toString('base64url');
  const sig = createHmac('sha256', getOtpSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyOtpVerificationToken(params: {
  token: string;
  email: string;
  purpose: string;
  nowMs?: number;
}): { valid: boolean; reason?: string } {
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
      email?: string;
      purpose?: string;
      exp?: number;
    };
    const now = params.nowMs ?? Date.now();
    if (!parsed.exp || now > parsed.exp) {
      return { valid: false, reason: 'Verification token expired' };
    }
    if (parsed.email !== params.email.trim().toLowerCase()) {
      return { valid: false, reason: 'Verification token email mismatch' };
    }
    if (parsed.purpose !== params.purpose.trim().toUpperCase()) {
      return { valid: false, reason: 'Verification token purpose mismatch' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Invalid verification token payload' };
  }
}

export function clearOtpStoreForTest() {
  challenges.clear();
  ipRequests.clear();
}
