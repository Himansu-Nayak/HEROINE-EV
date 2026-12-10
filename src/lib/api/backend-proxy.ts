import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl } from './configuration';

export async function forwardToBackend(
  request: NextRequest,
  backendPath: string,
  payload: unknown
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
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
