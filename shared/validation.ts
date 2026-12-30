/** Input rules shared by the renderer forms, the IPC handlers and the server. */

export interface ValidationResult {
  valid: boolean;
  value: string;
  error: string | null;
}

/**
 * Zoom meeting numbers are 9 to 11 digits. Personal link names are not accepted
 * here because the Meeting SDK joins by number.
 */
export function normalizeMeetingNumber(input: string): ValidationResult {
  const digits = input.replace(/[\s-]/g, '');
  if (!digits) return { valid: false, value: '', error: 'Enter the meeting ID.' };
  if (!/^\d+$/.test(digits)) {
    return { valid: false, value: digits, error: 'Meeting IDs contain digits only.' };
  }
  if (digits.length < 9 || digits.length > 11) {
    return { valid: false, value: digits, error: 'A meeting ID has 9 to 11 digits.' };
  }
  return { valid: true, value: digits, error: null };
}

export function normalizeDisplayName(input: string): ValidationResult {
  const value = input.trim().replace(/\s+/g, ' ');
  if (!value) return { valid: false, value, error: 'Enter the name other participants will see.' };
  if (value.length > 64) return { valid: false, value, error: 'Names are limited to 64 characters.' };
  return { valid: true, value, error: null };
}

export function normalizePassword(input: string): ValidationResult {
  const value = input.trim();
  if (value.length > 32) return { valid: false, value, error: 'Meeting passwords are 32 characters or fewer.' };
  return { valid: true, value, error: null };
}

export function formatMeetingNumber(digits: string): string {
  if (digits.length === 11) return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  if (digits.length === 10) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  if (digits.length === 9) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  return digits;
}

export function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
