import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl } from './configuration';
import { deriveClientIp } from '../http/client-ip';
import { BoundedExpiryStore } from '../util/bounded-expiry-store';

const PROXY_WINDOW_MS = 60_000;
const PROXY_MAX_REQUESTS_PER_CLIENT = 15;
const proxyClientBuckets = new BoundedExpiryStore<number[]>({ maxEntries: 5000 });

function checkProxyClientRateLimit(clientKey: string, now = Date.now()): boolean {
  const recent = (proxyClientBuckets.get(clientKey) || []).filter((ts) => now - ts < PROXY_WINDOW_MS);
  if (recent.length >= PROXY_MAX_REQUESTS_PER_CLIENT) {
    proxyClientBuckets.set(clientKey, recent, now + PROXY_WINDOW_MS);
    return false;
  }
  recent.push(now);
  proxyClientBuckets.set(clientKey, recent, now + PROXY_WINDOW_MS);
  return true;
}

export function clearProxyRateLimitForTest() {
  proxyClientBuckets.clear();
}

export async function forwardToBackend(
  request: NextRequest,
  backendPath: string,
  payload: unknown
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const clientIp = deriveClientIp(request.headers);
  if (!checkProxyClientRateLimit(clientIp)) {
    return {
      ok: false,
      status: 429,
      data: {
        ok: false,
        persisted: false,
        error: 'Too many requests from this client. Please wait before retrying.',
      },
    };
  }

  const url = `${getApiBaseUrl()}${backendPath}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'HEROINE-EV',
    'X-Request-ID': request.headers.get('x-request-id') || crypto.randomUUID(),
  };

  const cookie = request.headers.get('cookie');
  if (cookie) {
    headers['Cookie'] = cookie;
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });

    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok, status: res.status, data: json };
  } catch {
    return {
      ok: false,
      status: 503,
      data: {
        ok: false,
        persisted: false,
        error: 'Backend persistence service is currently unavailable. Submission was not recorded.',
      },
    };
  }
}

export function buildBackendErrorResponse(status: number, data: Record<string, unknown>) {
  const errorMessage =
    (typeof data.error === 'string' && data.error) ||
    (typeof data.message === 'string' && data.message) ||
    'Backend rejected the submission.';
  return NextResponse.json({ ok: false, persisted: false, error: errorMessage }, { status });
}
