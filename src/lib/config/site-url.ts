export const PRODUCTION_SITE_URL = 'https://heroineev.com';
export const LOCAL_SITE_URL = 'http://localhost:3000';

/** Resolve the public site origin without falling back to localhost in production. */
export function resolveSiteUrl(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return env.NODE_ENV === 'production' ? PRODUCTION_SITE_URL : LOCAL_SITE_URL;
}
