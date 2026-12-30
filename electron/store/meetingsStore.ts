import { randomUUID } from 'node:crypto';
import type { MeetingRecord, ScheduledMeeting } from '../../shared/types';
import { JsonFile } from './jsonFile';

interface StoreShape {
  meetings: MeetingRecord[];
  scheduled: ScheduledMeeting[];
}

const MAX_RECORDS = 200;
const MAX_SCHEDULED = 200;

export class MeetingsStore {
  private readonly file: JsonFile<StoreShape>;
  private value: StoreShape;

  constructor(filePath: string) {
    this.file = new JsonFile<StoreShape>(
      filePath,
      () => ({ meetings: [], scheduled: [] }),
      (raw) => {
        const stored = (raw ?? {}) as Partial<StoreShape>;
        return {
          meetings: Array.isArray(stored.meetings) ? stored.meetings.filter(isMeetingRecord) : [],
          scheduled: Array.isArray(stored.scheduled) ? stored.scheduled.filter(isScheduledMeeting) : [],
        };
      },
    );
    this.value = this.file.read();
  }

  list(): StoreShape {
    return { meetings: [...this.value.meetings], scheduled: [...this.value.scheduled] };
  }

  addMeeting(record: Omit<MeetingRecord, 'id'>): MeetingRecord {
    const entry: MeetingRecord = { ...record, id: randomUUID() };
    this.value.meetings = [entry, ...this.value.meetings].slice(0, MAX_RECORDS);
    this.file.write(this.value);
    return entry;
  }

  updateMeeting(id: string, patch: Partial<Omit<MeetingRecord, 'id'>>): MeetingRecord | null {
    const index = this.value.meetings.findIndex((meeting) => meeting.id === id);
    if (index === -1) return null;
    const current = this.value.meetings[index]!;
    const next: MeetingRecord = { ...current, ...patch };
    this.value.meetings[index] = next;
    this.file.write(this.value);
    return next;
  }

  addScheduled(entry: Omit<ScheduledMeeting, 'id' | 'createdAt'>): ScheduledMeeting {
    const scheduled: ScheduledMeeting = { ...entry, id: randomUUID(), createdAt: new Date().toISOString() };
    this.value.scheduled = [...this.value.scheduled, scheduled]
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, MAX_SCHEDULED);
    this.file.write(this.value);
    return scheduled;
  }

  removeScheduled(id: string): boolean {
    const next = this.value.scheduled.filter((entry) => entry.id !== id);
    const changed = next.length !== this.value.scheduled.length;
    if (changed) {
      this.value.scheduled = next;
      this.file.write(this.value);
    }
    return changed;
  }

  clearHistory(): void {
    this.value = { meetings: [], scheduled: this.value.scheduled };
    this.file.write(this.value);
  }
}

function isMeetingRecord(value: unknown): value is MeetingRecord {
  const record = value as Partial<MeetingRecord> | null;
  return !!record && typeof record.id === 'string' && typeof record.meetingNumber === 'string';
}

function isScheduledMeeting(value: unknown): value is ScheduledMeeting {
  const record = value as Partial<ScheduledMeeting> | null;
  return !!record && typeof record.id === 'string' && typeof record.startsAt === 'string';
}
