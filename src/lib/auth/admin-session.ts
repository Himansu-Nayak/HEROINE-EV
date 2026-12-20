/**
 * Server-side admin session authorization for Next.js route handlers.
 *
 * The Spring Boot backend is the single source of truth for sessions. It sets the
 * HttpOnly cookie named HEROINE_SESSION (case-sensitive) and validates session
 * state, revocation and expiry on GET /api/v1/auth/me.
 */

export const SESSION_COOKIE_NAME = 'HEROINE_SESSION';

export interface RequestWithHeaders {
  headers: {
    get(name: string): string | null;
  };
}

export interface AdminAuthorizationOptions {
  apiBaseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface AdminAuthorizationResult {
  authorized: boolean;
  roles: string[];
  reason?: string;
}

/**
 * Extracts the exact case-sensitive HEROINE_SESSION cookie value.
 * "heroine_session", "HEROINE_SESSION_OLD" or empty values never qualify.
 */
export function extractSessionCookie(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (name !== SESSION_COOKIE_NAME) continue;
    const value = part.slice(eq + 1).trim();
    if (value.length > 0 && value !== '""' && value !== "''") return value;
  }
  return null;
}

export function hasSessionCookie(cookieHeader: string | null | undefined): boolean {
  return extractSessionCookie(cookieHeader) !== null;
}

export async function authorizeAdminSession(
  request: RequestWithHeaders,
  allowedRoles: readonly string[],
  options: AdminAuthorizationOptions = {}
): Promise<AdminAuthorizationResult> {
  const cookieHeader = request.headers.get('cookie') || '';
  const sessionValue = extractSessionCookie(cookieHeader);
  if (!sessionValue) {
    return { authorized: false, roles: [], reason: 'Missing HEROINE_SESSION cookie' };
  }

  const apiBase = (options.apiBaseUrl ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? '').trim();
  if (!apiBase) {
    return { authorized: false, roles: [], reason: 'Backend API base URL is not configured' };
  }
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 5000;

  try {
    const response = await fetchImpl(`${apiBase.replace(/\/+$/, '')}/auth/me`, {
      method: 'GET',
      headers: {
        // Forward only the authoritative session cookie, never unrelated cookies.
        cookie: `${SESSION_COOKIE_NAME}=${sessionValue}`,
        accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      return {
        authorized: false,
        roles: [],
        reason: `Backend session rejected (HTTP ${response.status})`,
      };
    }
    const body = (await response.json()) as {
      success?: unknown;
      data?: { roles?: unknown; status?: unknown };
    };
    if (body?.success === false) {
      return { authorized: false, roles: [], reason: 'Backend session rejected' };
    }
    const data = body?.data;
    if (!data || typeof data !== 'object') {
      return { authorized: false, roles: [], reason: 'Invalid session response' };
    }
    if (typeof data.status !== 'string' || data.status.toUpperCase() !== 'ACTIVE') {
      return { authorized: false, roles: [], reason: 'Session account is not active' };
    }
    const roles = Array.isArray(data.roles)
      ? data.roles.filter((role): role is string => typeof role === 'string')
      : [];
    if (!roles.some((role) => allowedRoles.includes(role))) {
      return { authorized: false, roles, reason: 'Insufficient role for admin operation' };
    }
    return { authorized: true, roles };
  } catch {
    return {
      authorized: false,
      roles: [],
      reason: 'Backend session verification unavailable',
    };
  }
}
