import { describe, expect, it } from 'vitest';
import { clampTtl, generateSignature, verifySignature } from './signature';

const input = {
  sdkKey: 'test-sdk-key',
  sdkSecret: 'test-sdk-secret',
  meetingNumber: '8427362917',
  role: 1 as const,
  now: new Date('2026-12-30T10:00:00Z'),
};

describe('generateSignature', () => {
  it('produces a JWT that verifies with the same secret', () => {
    const { signature } = generateSignature(input);
    const result = verifySignature(signature, input.sdkSecret);
    expect(result.valid).toBe(true);
    expect(result.payload).toMatchObject({
      sdkKey: 'test-sdk-key',
      mn: '8427362917',
      role: 1,
      appKey: 'test-sdk-key',
    });
  });

  it('uses an HS256 header', () => {
    const { signature } = generateSignature(input);
    const [header] = signature.split('.');
    const decoded = JSON.parse(Buffer.from(header!, 'base64url').toString('utf8'));
    expect(decoded).toEqual({ alg: 'HS256', typ: 'JWT' });
  });

  it('sets exp and tokenExp from the ttl', () => {
    const { signature, issuedAt, expiresAt } = generateSignature({ ...input, ttlSeconds: 3600 });
    expect(expiresAt - issuedAt).toBe(3600);
    const payload = verifySignature(signature, input.sdkSecret).payload!;
    expect(payload.exp).toBe(expiresAt);
    expect(payload.tokenExp).toBe(expiresAt);
  });

  it('rejects a signature verified with a different secret', () => {
    const { signature } = generateSignature(input);
    expect(verifySignature(signature, 'another-secret').valid).toBe(false);
  });

  it('rejects malformed meeting numbers and missing credentials', () => {
    expect(() => generateSignature({ ...input, meetingNumber: '123' })).toThrow(/meeting number/i);
    expect(() => generateSignature({ ...input, sdkSecret: '' })).toThrow(/required/i);
  });

  it('clamps the ttl into Zoom’s allowed range', () => {
    expect(clampTtl(60)).toBe(1800);
    expect(clampTtl(999999)).toBe(172800);
    expect(clampTtl(undefined)).toBe(7200);
  });
});
