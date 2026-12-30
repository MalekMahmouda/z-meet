import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from './defaults';
import { JsonFile, mergeDefaults } from './jsonFile';
import { MeetingsStore } from './meetingsStore';
import { SettingsStore } from './settingsStore';

const dir = (): string => mkdtempSync(join(tmpdir(), 'zmeet-'));

describe('mergeDefaults', () => {
  it('keeps defaults for missing keys and merges nested objects', () => {
    const merged = mergeDefaults(DEFAULT_SETTINGS as unknown as Record<string, unknown>, {
      theme: 'light',
      notifications: { reminderMinutes: 20 },
    });
    expect(merged.theme).toBe('light');
    expect((merged.notifications as { reminderMinutes: number }).reminderMinutes).toBe(20);
    expect((merged.notifications as { joinLeaveSounds: boolean }).joinLeaveSounds).toBe(true);
    expect(merged.privacy).toEqual(DEFAULT_SETTINGS.privacy);
  });

  it('falls back to defaults for non-object input', () => {
    expect(mergeDefaults(DEFAULT_SETTINGS as unknown as Record<string, unknown>, null).theme).toBe('dark');
  });
});

describe('JsonFile', () => {
  it('writes atomically and reads back', () => {
    const file = join(dir(), 'value.json');
    const store = new JsonFile<{ a: number }>(file, () => ({ a: 1 }), (raw) => raw as { a: number });
    expect(store.read()).toEqual({ a: 1 });
    store.write({ a: 5 });
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ a: 5 });
    expect(store.read()).toEqual({ a: 5 });
  });

  it('recovers from a corrupt file instead of crashing', () => {
    const file = join(dir(), 'value.json');
    writeFileSync(file, '{ not json');
    const store = new JsonFile<{ a: number }>(file, () => ({ a: 1 }), (raw) => raw as { a: number });
    expect(store.read()).toEqual({ a: 1 });
  });
});

describe('SettingsStore', () => {
  it('persists updates across instances', () => {
    const file = join(dir(), 'settings.json');
    const first = new SettingsStore(file);
    first.updateSettings({ theme: 'light' });
    const second = new SettingsStore(file);
    expect(second.getSettings().theme).toBe('light');
  });
});

describe('MeetingsStore', () => {
  it('records, updates and clears meetings', () => {
    const store = new MeetingsStore(join(dir(), 'meetings.json'));
    const record = store.addMeeting({
      meetingNumber: '8427362917',
      topic: 'Design review',
      role: 'host',
      startedAt: new Date().toISOString(),
      endedAt: null,
      durationSeconds: 0,
      participantCount: 0,
    });
    const updated = store.updateMeeting(record.id, { durationSeconds: 120, participantCount: 4 });
    expect(updated?.durationSeconds).toBe(120);
    expect(store.list().meetings).toHaveLength(1);
    store.clearHistory();
    expect(store.list().meetings).toHaveLength(0);
  });

  it('sorts scheduled meetings by start time', () => {
    const store = new MeetingsStore(join(dir(), 'meetings.json'));
    const base = { meetingNumber: '123456789', password: '', durationMinutes: 30 };
    store.addScheduled({ ...base, topic: 'Later', startsAt: '2026-12-31T12:00:00.000Z' });
    store.addScheduled({ ...base, topic: 'Sooner', startsAt: '2026-12-30T12:00:00.000Z' });
    expect(store.list().scheduled.map((entry) => entry.topic)).toEqual(['Sooner', 'Later']);
  });
});
