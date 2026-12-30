import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Small, dependency-free JSON persistence with atomic writes.
 *
 * Writes go to a sibling temp file first and are then renamed over the target,
 * so a crash or a power cut can never leave a half-written settings file behind.
 */
export class JsonFile<T> {
  constructor(
    private readonly filePath: string,
    private readonly fallback: () => T,
    private readonly revive: (raw: unknown) => T,
  ) {}

  read(): T {
    if (!existsSync(this.filePath)) return this.fallback();
    try {
      const raw = JSON.parse(readFileSync(this.filePath, 'utf8')) as unknown;
      return this.revive(raw);
    } catch (error) {
      // A corrupt file must not brick the app: keep a copy for support and
      // continue with defaults.
      const backup = `${this.filePath}.corrupt-${Date.now()}`;
      try {
        renameSync(this.filePath, backup);
      } catch {
        /* the backup is best effort */
      }
      console.error(`[store] could not read ${this.filePath}, moved to ${backup}:`, error);
      return this.fallback();
    }
  }

  write(value: T): void {
    const directory = dirname(this.filePath);
    if (!existsSync(directory)) mkdirSync(directory, { recursive: true });
    const temp = `${this.filePath}.tmp`;
    writeFileSync(temp, JSON.stringify(value, null, 2), 'utf8');
    renameSync(temp, this.filePath);
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Merge stored values over defaults, one level of nested objects deep. */
export function mergeDefaults<T extends Record<string, unknown>>(defaults: T, stored: unknown): T {
  if (!isRecord(stored)) return structuredClone(defaults);
  const merged: Record<string, unknown> = { ...defaults };
  for (const [key, value] of Object.entries(stored)) {
    const base = (defaults as Record<string, unknown>)[key];
    if (isRecord(base) && isRecord(value)) {
      merged[key] = { ...base, ...value };
    } else if (value !== undefined) {
      merged[key] = value;
    }
  }
  return merged as T;
}
