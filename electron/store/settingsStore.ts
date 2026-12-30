import type { AppSettings, Profile } from '../../shared/types';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from './defaults';
import { JsonFile, mergeDefaults } from './jsonFile';

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

export class SettingsStore {
  private readonly file: JsonFile<{ settings: AppSettings; profile: Profile }>;
  private value: { settings: AppSettings; profile: Profile };

  constructor(filePath: string) {
    this.file = new JsonFile(
      filePath,
      () => ({ settings: structuredClone(DEFAULT_SETTINGS), profile: structuredClone(DEFAULT_PROFILE) }),
      (raw) => {
        const stored = (raw ?? {}) as Record<string, unknown>;
        return {
          settings: mergeDefaults(DEFAULT_SETTINGS as unknown as Record<string, unknown>, stored.settings) as unknown as AppSettings,
          profile: mergeDefaults(DEFAULT_PROFILE as unknown as Record<string, unknown>, stored.profile) as unknown as Profile,
        };
      },
    );
    this.value = this.file.read();
  }

  getSettings(): AppSettings {
    return this.value.settings;
  }

  getProfile(): Profile {
    return this.value.profile;
  }

  updateSettings(patch: DeepPartial<AppSettings>): AppSettings {
    this.value.settings = mergeDefaults(
      this.value.settings as unknown as Record<string, unknown>,
      patch as unknown as Record<string, unknown>,
    ) as unknown as AppSettings;
    this.file.write(this.value);
    return this.value.settings;
  }

  updateProfile(patch: Partial<Profile>): Profile {
    this.value.profile = { ...this.value.profile, ...patch };
    this.file.write(this.value);
    return this.value.profile;
  }

  reset(): AppSettings {
    this.value.settings = structuredClone(DEFAULT_SETTINGS);
    this.file.write(this.value);
    return this.value.settings;
  }
}
