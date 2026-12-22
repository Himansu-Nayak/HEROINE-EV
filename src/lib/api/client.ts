import { getApiConfig } from './configuration';
import { ApiClientError } from './errors';
import type { ApiResponse } from './types';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { baseUrl, timeoutMs: defaultTimeout } = getApiConfig();
  const timeoutMs = options.timeoutMs ?? defaultTimeout;
  const requestId = createRequestId();
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('Request timeout')), timeoutMs);

  const onExternalAbort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        'X-Request-ID': requestId,
        'X-Requested-With': 'HEROINE-EV',
        ...options.headers,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    let parsed: ApiResponse<T>;
    try {
      parsed = (await response.json()) as ApiResponse<T>;
    } catch {
      throw new ApiClientError({
        message: 'Invalid JSON response from server',
        status: response.status,
        code: 'INVALID_RESPONSE',
        requestId,
      });
    }

    if (!response.ok || !parsed.success) {
      throw new ApiClientError({
        message: parsed.error?.message || `HTTP ${response.status} request failed`,
        status: response.status,
        code: parsed.error?.code || 'API_ERROR',
        details: parsed.error?.details ?? [],
        requestId: response.headers.get('X-Request-ID') || requestId,
      });
    }

    return parsed.data as T;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError({
        message: `Request timed out after ${timeoutMs}ms`,
        status: 408,
        code: 'TIMEOUT',
        requestId,
      });
    }
    throw new ApiClientError({
      message: err instanceof Error ? err.message : 'Network request failed',
      status: 0,
      code: 'NETWORK_ERROR',
      requestId,
    });
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}
