import type { MeetingRecord } from '../../../shared/types';

export function formatMeetingId(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 11) return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  if (digits.length === 10) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  if (digits.length === 9) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  return value;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0m';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${Math.round(seconds)}s`;
}

export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const parts = [minutes.toString().padStart(2, '0'), secs.toString().padStart(2, '0')];
  if (hours > 0) parts.unshift(hours.toString());
  return parts.join(':');
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown time';
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  return timeFormatter.format(date);
}

export function formatRelative(iso: string, now = Date.now()): string {
  const date = new Date(iso).getTime();
  if (Number.isNaN(date)) return 'Unknown';
  const diffMinutes = Math.round((date - now) / 60_000);
  const abs = Math.abs(diffMinutes);
  if (abs < 1) return 'now';
  if (abs < 60) return relativeFormatter.format(diffMinutes, 'minute');
  if (abs < 60 * 24) return relativeFormatter.format(Math.round(diffMinutes / 60), 'hour');
  return relativeFormatter.format(Math.round(diffMinutes / (60 * 24)), 'day');
}

export function describeRecord(record: MeetingRecord): string {
  const started = formatDateTime(record.startedAt);
  const length = record.durationSeconds > 0 ? formatDuration(record.durationSeconds) : 'no duration recorded';
  return `${started} · ${length}`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  if (parts.length === 0) return 'Z';
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
}
