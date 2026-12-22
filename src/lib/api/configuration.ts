export const DEFAULT_API_BASE_URL = 'http://localhost:8080/api/v1';
export const DEFAULT_API_TIMEOUT_MS = 10_000;

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!configured) return DEFAULT_API_BASE_URL;
  return configured.replace(/\/+$/, '');
}

export function getApiConfig() {
  return {
    baseUrl: getApiBaseUrl(),
    timeoutMs: DEFAULT_API_TIMEOUT_MS,
  };
}
