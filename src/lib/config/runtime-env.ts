export interface RuntimeEnvValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function present(env: NodeJS.ProcessEnv, key: string): boolean {
  return Boolean(env[key]?.trim());
}

/**
 * Validates required production runtime variables without logging values.
 * Called from instrumentation.ts at server startup. Skipped in non-production
 * and during `next build` static compilation.
 */
export function validateProductionEnvironment(
  env: NodeJS.ProcessEnv = process.env,
  options: { phase?: string } = {}
): RuntimeEnvValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (env.NODE_ENV !== 'production') {
    return { ok: true, errors, warnings };
  }
  const phase = options.phase ?? env.NEXT_PHASE ?? '';
  if (phase === 'phase-production-build' || phase.startsWith('phase-production-build')) {
    return { ok: true, errors, warnings };
  }

  const databaseUrl = env.DATABASE_URL?.trim();
  const hasSplitDb =
    present(env, 'DB_HOST') &&
    present(env, 'DB_NAME') &&
    present(env, 'DB_USERNAME') &&
    present(env, 'DB_PASSWORD');
  if (!databaseUrl && !hasSplitDb) {
    errors.push('DATABASE_URL or DB_HOST/DB_NAME/DB_USERNAME/DB_PASSWORD is required');
  } else if (databaseUrl && !/^postgres(?:ql)?:\/\//.test(databaseUrl)) {
    errors.push('DATABASE_URL must use postgres:// or postgresql://');
  }

  const otpSecret = env.OTP_HASH_SECRET?.trim() || '';
  if (otpSecret.length < 32) {
    errors.push('OTP_HASH_SECRET must be at least 32 characters');
  }

  const siteUrl = env.NEXT_PUBLIC_SITE_URL?.trim() || '';
  if (!siteUrl) {
    errors.push('NEXT_PUBLIC_SITE_URL is required in production');
  } else {
    try {
      const parsed = new URL(siteUrl);
      const allowLoopbackHttpForCiE2e =
        env.CI === 'true' &&
        env.HEROINE_E2E_LOCAL === 'true' &&
        parsed.protocol === 'http:' &&
        (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost');
      if (parsed.protocol !== 'https:' && !allowLoopbackHttpForCiE2e) {
        errors.push('NEXT_PUBLIC_SITE_URL must use https in production');
      }
    } catch {
      errors.push('NEXT_PUBLIC_SITE_URL must be a valid absolute URL');
    }
  }

  const apiBase = env.NEXT_PUBLIC_API_BASE_URL?.trim() || '';
  if (!apiBase) {
    errors.push('NEXT_PUBLIC_API_BASE_URL is required in production');
  } else {
    try {
      const parsed = new URL(apiBase);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push('NEXT_PUBLIC_API_BASE_URL must use http or https');
      } else if (parsed.username || parsed.password) {
        errors.push('NEXT_PUBLIC_API_BASE_URL must not embed credentials');
      }
    } catch {
      errors.push('NEXT_PUBLIC_API_BASE_URL must be a valid absolute URL');
    }
  }

  const resendKey = env.RESEND_API_KEY?.trim() || '';
  if (!resendKey.startsWith('re_') || resendKey.length < 16) {
    errors.push('RESEND_API_KEY must be a valid re_ key');
  }
  const fromEmail = env.RESEND_FROM_EMAIL?.trim() || '';
  if (!fromEmail || !fromEmail.toLowerCase().includes('@heroineev.com')) {
    errors.push('RESEND_FROM_EMAIL must use the verified heroineev.com domain');
  }
  if (!present(env, 'RESEND_WEBHOOK_SECRET')) {
    errors.push('RESEND_WEBHOOK_SECRET is required in production');
  }
  const adminEmail = env.ADMIN_NOTIFICATION_EMAIL?.trim() || '';
  if (!EMAIL_RE.test(adminEmail)) {
    errors.push('ADMIN_NOTIFICATION_EMAIL must be a valid email address');
  }

  const proxyHops = env.HEROINE_TRUSTED_PROXY_HOPS?.trim();
  if (proxyHops !== undefined && proxyHops !== '') {
    const hops = Number(proxyHops);
    if (!Number.isInteger(hops) || hops < 0 || hops > 10) {
      errors.push('HEROINE_TRUSTED_PROXY_HOPS must be an integer between 0 and 10');
    }
  }
  if (!proxyHops || proxyHops === '0') {
    warnings.push(
      'HEROINE_TRUSTED_PROXY_HOPS is 0; X-Forwarded-For is ignored and OTP rate limiting uses a shared bucket'
    );
  }

  const gatewayPairs: Array<[string, string, string]> = [
    ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'Razorpay'],
    ['CASHFREE_APP_ID', 'CASHFREE_SECRET_KEY', 'Cashfree'],
    ['PHONEPE_MERCHANT_ID', 'PHONEPE_SALT_KEY', 'PhonePe'],
  ];
  for (const [a, b, label] of gatewayPairs) {
    const hasA = present(env, a);
    const hasB = present(env, b);
    if (hasA !== hasB) {
      errors.push(`${label} configuration requires both ${a} and ${b}`);
    }
  }
  if (present(env, 'RAZORPAY_KEY_ID') && !present(env, 'RAZORPAY_WEBHOOK_SECRET')) {
    warnings.push('RAZORPAY_WEBHOOK_SECRET is not set; webhook processing will fail closed (503)');
  }
  if (!present(env, 'REDIS_URL')) {
    warnings.push('REDIS_URL is not configured; OTP rate limiting uses PostgreSQL buckets when available');
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function assertProductionEnvironment(
  env: NodeJS.ProcessEnv = process.env,
  options: { phase?: string } = {}
): RuntimeEnvValidationResult {
  const result = validateProductionEnvironment(env, options);
  if (!result.ok) {
    throw new Error(`Invalid production environment configuration: ${result.errors.join('; ')}`);
  }
  return result;
}
