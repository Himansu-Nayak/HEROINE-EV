import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { sendTransactionalEmail } from './email-service';
import { emailAddressSchema } from './email-validators';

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

function hashOtp(otp: string, saltHex: string): string {
  return createHmac('sha256', getOtpSecret()).update(`${saltHex}:${otp}`).digest('hex');
}

function checkIpRateLimit(clientIp: string, now: number): boolean {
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
  nowMs?: number;
}): Promise<{
  ok: boolean;
  rateLimited?: boolean;
  cooldownRemainingSec?: number;
  emailConfigured?: boolean;
  message: string;
}> {
  const parsed = emailAddressSchema.safeParse(params.email);
  if (!parsed.success) {
    return { ok: false, message: 'If the email is eligible, a verification code has been sent.' };
  }
  const normalizedEmail = parsed.data.toLowerCase();
  const now = params.nowMs ?? Date.now();

  if (!checkIpRateLimit(params.clientIp, now)) {
    return {
      ok: false,
      rateLimited: true,
      message: 'Too many verification requests. Please try again later.',
    };
  }

  const existing = challenges.get(normalizedEmail);
  if (existing && now - existing.lastSentAt < OTP_COOLDOWN_MS) {
    const remaining = Math.ceil((OTP_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    return {
      ok: false,
      rateLimited: true,
      cooldownRemainingSec: remaining,
      message: 'Please wait before requesting another verification code.',
    };
  }

  const otpCode = generateSecureOtpCode();
  const saltHex = randomBytes(16).toString('hex');
  const hashHex = hashOtp(otpCode, saltHex);

  challenges.set(normalizedEmail, {
    hashHex,
    saltHex,
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
    lastSentAt: now,
  });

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
    message: 'If the email is eligible, a verification code has been sent.',
  };
}

export function verifyEmailOtp(params: {
  email: string;
  otpCode: string;
  nowMs?: number;
}): { ok: boolean; reason?: 'INVALID_OR_EXPIRED' | 'MAX_ATTEMPTS' } {
  const parsed = emailAddressSchema.safeParse(params.email);
  if (!parsed.success || !/^\d{6}$/.test(params.otpCode.trim())) {
    return { ok: false, reason: 'INVALID_OR_EXPIRED' };
  }

  const normalizedEmail = parsed.data.toLowerCase();
  const now = params.nowMs ?? Date.now();
  const challenge = challenges.get(normalizedEmail);

  if (!challenge || now > challenge.expiresAt) {
    if (challenge && now > challenge.expiresAt) challenges.delete(normalizedEmail);
    return { ok: false, reason: 'INVALID_OR_EXPIRED' };
  }

  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    challenges.delete(normalizedEmail);
    return { ok: false, reason: 'MAX_ATTEMPTS' };
  }

  challenge.attempts += 1;
  const candidateHex = hashOtp(params.otpCode.trim(), challenge.saltHex);
  const match = timingSafeEqual(Buffer.from(candidateHex, 'hex'), Buffer.from(challenge.hashHex, 'hex'));

  if (!match) {
    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      challenges.delete(normalizedEmail);
      return { ok: false, reason: 'MAX_ATTEMPTS' };
    }
    return { ok: false, reason: 'INVALID_OR_EXPIRED' };
  }

  // Atomic single-use consumption
  challenges.delete(normalizedEmail);
  return { ok: true };
}

export function clearOtpStoreForTest() {
  challenges.clear();
  ipRequests.clear();
}
