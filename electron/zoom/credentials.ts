import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ZoomCredentials {
  sdkKey: string;
  sdkSecret: string;
  ttlSeconds: number;
}

export interface CredentialsReport {
  configured: boolean;
  source: string | null;
  reason: string | null;
}

/**
 * Reads Zoom credentials from the environment or from a .env file that lives
 * next to the app's user data (never inside the renderer bundle).
 */
export function loadCredentials(envDirs: string[]): { credentials: ZoomCredentials | null; report: CredentialsReport } {
  const fileVars = readEnvFiles(envDirs);
  const sdkKey = (process.env.ZOOM_SDK_KEY ?? fileVars.ZOOM_SDK_KEY ?? '').trim();
  const sdkSecret = (process.env.ZOOM_SDK_SECRET ?? fileVars.ZOOM_SDK_SECRET ?? '').trim();
  const ttl = Number.parseInt(process.env.ZOOM_SIGNATURE_TTL ?? fileVars.ZOOM_SIGNATURE_TTL ?? '', 10);

  if (!sdkKey || !sdkSecret) {
    return {
      credentials: null,
      report: {
        configured: false,
        source: null,
        reason: 'No Zoom Meeting SDK key and secret found. Add them to the app .env file or the environment.',
      },
    };
  }
  const source = process.env.ZOOM_SDK_KEY ? 'environment' : '.env file';
  return {
    credentials: { sdkKey, sdkSecret, ttlSeconds: Number.isFinite(ttl) ? ttl : 7200 },
    report: { configured: true, source, reason: null },
  };
}

function readEnvFiles(dirs: string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const dir of dirs) {
    const file = join(dir, '.env');
    if (!existsSync(file)) continue;
    try {
      for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
        const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
        if (!match) continue;
        const key = match[1]!;
        const raw = match[2] ?? '';
        values[key] = raw.replace(/^["']|["']$/g, '');
      }
    } catch (error) {
      console.error(`[credentials] could not read ${file}:`, error);
    }
  }
  return values;
}
