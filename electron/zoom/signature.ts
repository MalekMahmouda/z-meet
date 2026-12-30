import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Meeting SDK JWT generation (HS256).
 *
 * This runs only in the Node side of Z-Meet (Electron main process and the
 * optional standalone server). The SDK secret never reaches the renderer.
 *
 * Payload follows Zoom's Meeting SDK authorization spec:
 *   { sdkKey, mn, role, iat, exp, tokenExp, appKey }
 * where `mn` is the meeting number, `role` is 1 for host and 0 for participant,
 * and `tokenExp` mirrors `exp`.
 *
 * Reference: developers.zoom.us/docs/meeting-sdk/auth
 */

export interface SignatureInput {
  sdkKey: string;
  sdkSecret: string;
  meetingNumber: string;
  role: 0 | 1;
  ttlSeconds?: number;
  /** Injectable clock, used by the tests. */
  now?: Date;
}

export interface SignatureResult {
  signature: string;
  issuedAt: number;
  expiresAt: number;
}

export const MIN_TTL_SECONDS = 1800;
export const MAX_TTL_SECONDS = 172800;
export const DEFAULT_TTL_SECONDS = 7200;

export function clampTtl(ttlSeconds: number | undefined): number {
  if (!ttlSeconds || Number.isNaN(ttlSeconds)) return DEFAULT_TTL_SECONDS;
  return Math.min(MAX_TTL_SECONDS, Math.max(MIN_TTL_SECONDS, Math.floor(ttlSeconds)));
}

export function generateSignature(input: SignatureInput): SignatureResult {
  const { sdkKey, sdkSecret, meetingNumber, role } = input;
  if (!sdkKey || !sdkSecret) {
    throw new Error('Zoom SDK key and secret are required to sign a meeting token.');
  }
  if (!/^\d{9,11}$/.test(meetingNumber)) {
    throw new Error('A signature needs a 9 to 11 digit meeting number.');
  }
  if (role !== 0 && role !== 1) {
    throw new Error('Signature role must be 0 (participant) or 1 (host).');
  }

  const iat = Math.floor((input.now ?? new Date()).getTime() / 1000) - 30;
  const exp = iat + clampTtl(input.ttlSeconds);
  // video_webrtc_mode: Zoom's Web SDK switches to WebRTC video when this is
  // set, which enables gallery view without SharedArrayBuffer (and therefore
  // without the cross-origin isolation that blocks Zoom's own CDN assets).
  const payload = {
    sdkKey,
    mn: meetingNumber,
    role,
    iat,
    exp,
    tokenExp: exp,
    appKey: sdkKey,
    video_webrtc_mode: 1,
  };
  const header = { alg: 'HS256', typ: 'JWT' };

  const encodedHeader = base64Url(JSON.stringify(header));
  const encodedPayload = base64Url(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = createHmac('sha256', sdkSecret).update(signingInput).digest('base64url');

  return { signature: `${signingInput}.${signature}`, issuedAt: iat, expiresAt: exp };
}

/** Verifies a token with the same secret. Used by tests and by the server's self-check. */
export function verifySignature(token: string, sdkSecret: string): { valid: boolean; payload: Record<string, unknown> | null } {
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, payload: null };
  const [header, payload, signature] = parts as [string, string, string];
  const expected = createHmac('sha256', sdkSecret).update(`${header}.${payload}`).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  const valid = a.length === b.length && timingSafeEqual(a, b);
  if (!valid) return { valid: false, payload: null };
  try {
    return { valid: true, payload: JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown> };
  } catch {
    return { valid: false, payload: null };
  }
}

function base64Url(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}
