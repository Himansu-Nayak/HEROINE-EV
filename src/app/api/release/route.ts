import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface SafeReleaseMetadata {
  sha?: string;
  short_sha?: string;
  release_id?: string;
}

function readSafeReleaseMetadata(): SafeReleaseMetadata {
  // Only inspect release.json co-located with the running frontend package
  // (current/frontend/.. -> current/release.json, or current/frontend/release.json).
  // Never fall back to an unrelated absolute path that could report a stale SHA.
  const candidates = [
    path.resolve(process.cwd(), '..', 'release.json'),
    path.resolve(process.cwd(), 'release.json'),
  ];

  for (const filePath of candidates) {
    try {
      if (fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
        const parsed = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ filePath, 'utf8')) as Record<string, unknown>;
        return {
          sha: typeof parsed.sha === 'string' && parsed.sha.trim() ? parsed.sha.trim() : undefined,
          short_sha: typeof parsed.short_sha === 'string' && parsed.short_sha.trim() ? parsed.short_sha.trim() : undefined,
          release_id: typeof parsed.release_id === 'string' && parsed.release_id.trim() ? parsed.release_id.trim() : undefined,
        };
      }
    } catch {
      // Ignore unreadable metadata and fall through safely.
    }
  }

  return {};
}

export async function GET() {
  const meta = readSafeReleaseMetadata();
  const sha = meta.sha || process.env.HEROINE_RELEASE_SHA?.trim() || 'untagged';
  const shortSha = meta.short_sha || (sha !== 'untagged' ? sha.slice(0, 12) : 'untagged');

  return NextResponse.json(
    {
      ok: true,
      service: 'heroine-ev-frontend',
      sha,
      shortSha,
      releaseId: meta.release_id || process.env.HEROINE_RELEASE_ID?.trim() || null,
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
