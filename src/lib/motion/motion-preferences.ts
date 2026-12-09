export const KML_PAUSE_STORAGE_KEY = 'heroine-kml-paused';

export function readSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function readStoredMotionPaused(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(KML_PAUSE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeStoredMotionPaused(paused: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KML_PAUSE_STORAGE_KEY, paused ? 'true' : 'false');
  } catch {
    // Ignore storage restriction errors in private browsing
  }
}
