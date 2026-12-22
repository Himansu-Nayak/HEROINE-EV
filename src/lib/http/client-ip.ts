import { isIP } from 'node:net';

export interface HeaderSource {
  get(name: string): string | null;
}

export const DEFAULT_UNTRUSTED_CLIENT_KEY = 'direct-peer-unverified';

/**
 * Number of trusted reverse proxies that append to X-Forwarded-For.
 * Default is 0: the application ignores X-Forwarded-For entirely so a client
 * cannot spoof its way around per-IP rate limits. Operators behind a known
 * proxy chain must opt in explicitly with HEROINE_TRUSTED_PROXY_HOPS.
 */
export function parseTrustedProxyHops(raw: string | undefined | null): number {
  if (raw === undefined || raw === null || raw.trim() === '') return 0;
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10) return 0;
  return parsed;
}

export function normalizeIpCandidate(candidate: string): string | null {
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  // Reject zone identifiers and malformed values; accept plain IPv4/IPv6 only.
  if (trimmed.includes('%')) return null;
  if (isIP(trimmed) === 0) return null;
  return trimmed.toLowerCase();
}

/**
 * Derives a stable client IP key without trusting arbitrary client headers.
 *
 * X-Forwarded-For is only consulted when trustedProxyHops > 0. Each trusted
 * proxy appends the previous hop to the right side of the header, so the
 * client address is the entry located `trustedProxyHops` positions from the
 * right. Any missing or malformed entry falls back to a single shared bucket.
 */
export function deriveClientIp(
  headers: HeaderSource,
  options: { trustedProxyHops?: number; fallback?: string } = {}
): string {
  const hops =
    options.trustedProxyHops !== undefined
      ? parseTrustedProxyHops(String(options.trustedProxyHops))
      : parseTrustedProxyHops(process.env.HEROINE_TRUSTED_PROXY_HOPS);
  const fallback = options.fallback || DEFAULT_UNTRUSTED_CLIENT_KEY;
  if (hops === 0) return fallback;

  const forwarded = headers.get('x-forwarded-for');
  if (!forwarded) return fallback;
  const chain = forwarded
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (chain.length < hops) return fallback;
  const candidate = chain[chain.length - hops];
  return normalizeIpCandidate(candidate) || fallback;
}
