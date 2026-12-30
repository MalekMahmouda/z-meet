import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The Zoom Meeting SDK for Electron is a native Node addon that Zoom ships as a
 * download from the App Marketplace (it is not published on npm). Z-Meet never
 * bundles it: the user builds it on Windows following Zoom's instructions and
 * drops the result in one of the locations below.
 */
export interface ZoomSdkModule {
  init?: (options: Record<string, unknown>) => Promise<unknown> | unknown;
  auth?: (options: Record<string, unknown>) => Promise<unknown> | unknown;
  join?: (options: Record<string, unknown>) => Promise<unknown> | unknown;
  start?: (options: Record<string, unknown>) => Promise<unknown> | unknown;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  [key: string]: unknown;
}

export interface LoadedSdk {
  module: ZoomSdkModule;
  source: string;
  version: string | null;
}

export type LoadResult = { ok: true; sdk: LoadedSdk } | { ok: false; reason: string; tried: string[] };

const requireFromHere = createRequire(join(process.cwd(), 'package.json'));

export function loadZoomSdk(options: { resourcesPath: string; userDataPath: string; appPath: string }): LoadResult {
  const candidates: Array<{ label: string; path: string }> = [
    { label: 'environment (ZOOM_SDK_MODULE_PATH)', path: process.env.ZOOM_SDK_MODULE_PATH ?? '' },
    { label: 'bundled with the app', path: join(options.resourcesPath, 'zoom-sdk') },
    { label: 'user data folder', path: join(options.userDataPath, 'zoom-sdk') },
    { label: 'project node_modules', path: join(options.appPath, 'node_modules', '@zoom', 'meetingsdk-electron') },
  ].filter((candidate) => candidate.path !== '');

  const tried: string[] = [];

  for (const candidate of candidates) {
    if (!existsSync(candidate.path)) {
      tried.push(`${candidate.label}: not found at ${candidate.path}`);
      continue;
    }
    try {
      const loaded = requireFromHere(candidate.path) as unknown;
      const module = normalizeModule(loaded);
      if (!module) {
        tried.push(`${candidate.label}: module loaded but does not expose init/auth/join`);
        continue;
      }
      return {
        ok: true,
        sdk: { module, source: candidate.label, version: readVersion(candidate.path) },
      };
    } catch (error) {
      tried.push(`${candidate.label}: ${(error as Error).message}`);
    }
  }

  return {
    ok: false,
    reason:
      'The Zoom Meeting SDK for Electron native module is not installed. Z-Meet ships the integration code, not Zoom\'s binaries.',
    tried,
  };
}

function normalizeModule(loaded: unknown): ZoomSdkModule | null {
  const direct = loaded as ZoomSdkModule | null;
  if (direct && typeof direct.init === 'function' && typeof direct.auth === 'function' && typeof direct.join === 'function') {
    return direct;
  }
  const withDefault = (loaded as { default?: ZoomSdkModule } | null)?.default;
  if (withDefault && typeof withDefault.init === 'function' && typeof withDefault.auth === 'function') {
    return withDefault;
  }
  return null;
}

function readVersion(path: string): string | null {
  try {
    const manifest = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8')) as { version?: string };
    return manifest.version ?? null;
  } catch {
    return null;
  }
}
