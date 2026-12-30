import { describe, expect, it } from 'vitest';
import { formatMeetingNumber, isValidTimezone, normalizeDisplayName, normalizeMeetingNumber, normalizePassword } from './validation';

describe('normalizeMeetingNumber', () => {
  it('accepts 9 to 11 digits with separators', () => {
    expect(normalizeMeetingNumber('842 736 2917')).toEqual({ valid: true, value: '8427362917', error: null });
    expect(normalizeMeetingNumber('123-456-789').valid).toBe(true);
  });

  it('rejects short, long and non-numeric ids', () => {
    expect(normalizeMeetingNumber('12345678').valid).toBe(false);
    expect(normalizeMeetingNumber('123456789012').valid).toBe(false);
    expect(normalizeMeetingNumber('842abc').valid).toBe(false);
    expect(normalizeMeetingNumber('').error).toMatch(/enter/i);
  });
});

describe('normalizeDisplayName', () => {
  it('collapses whitespace and trims', () => {
    expect(normalizeDisplayName('  Malek   Mahmoud ').value).toBe('Malek Mahmoud');
  });

  it('rejects empty and oversized names', () => {
    expect(normalizeDisplayName('   ').valid).toBe(false);
    expect(normalizeDisplayName('a'.repeat(65)).valid).toBe(false);
  });
});

describe('normalizePassword', () => {
  it('allows empty passwords and rejects long ones', () => {
    expect(normalizePassword('').valid).toBe(true);
    expect(normalizePassword('x'.repeat(33)).valid).toBe(false);
  });
});

describe('formatMeetingNumber', () => {
  it('groups digits for display', () => {
    expect(formatMeetingNumber('8427362917')).toBe('842 736 2917');
    expect(formatMeetingNumber('123456789')).toBe('123 456 789');
    expect(formatMeetingNumber('12')).toBe('12');
  });
});

describe('isValidTimezone', () => {
  it('checks against the ICU database', () => {
    expect(isValidTimezone('Asia/Riyadh')).toBe(true);
    expect(isValidTimezone('Mars/Olympus')).toBe(false);
  });
});
