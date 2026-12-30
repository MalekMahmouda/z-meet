import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import { generateSignature } from '../electron/zoom/signature';
import { loadCredentials } from '../electron/zoom/credentials';

/**
 * Optional standalone signature service.
 *
 * The desktop app can sign tokens itself in its main process, but teams that
 * deploy Z-Meet widely should keep the SDK secret on a server instead. This is
 * that server: it holds the credentials, validates every request, rate limits
 * callers, and returns only a short-lived JWT.
 */
const credentials = loadCredentials([process.cwd()]);
if (!credentials.credentials) {
  console.error(`[z-meet server] ${credentials.report.reason}`);
  console.error('[z-meet server] Copy .env.example to .env and fill ZOOM_SDK_KEY / ZOOM_SDK_SECRET.');
  process.exit(1);
}

const { sdkKey, sdkSecret, ttlSeconds } = credentials.credentials;
const port = Number.parseInt(process.env.PORT ?? '8787', 10);
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const requestSchema = z.object({
  meetingNumber: z.string().regex(/^\d{9,11}$/),
  role: z.union([z.literal(0), z.literal(1)]).default(0),
});

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8kb' }));

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'content-type');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.sendStatus(origin && allowedOrigins.includes(origin) ? 204 : 403);
    return;
  }
  next();
});

const hits = new Map<string, number[]>();
const LIMIT = 30;
const WINDOW_MS = 60_000;

function rateLimit(req: Request, res: Response, next: () => void): void {
  const key = req.ip ?? 'unknown';
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= LIMIT) {
    res.status(429).json({ error: 'Too many signature requests. Try again in a minute.' });
    return;
  }
  recent.push(now);
  hits.set(key, recent);
  next();
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, sdkConfigured: true, sdkKeyTail: sdkKey.slice(-4) });
});

app.post('/api/signature', rateLimit, (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Expected { meetingNumber: string, role: 0 | 1 }.' });
    return;
  }
  try {
    const result = generateSignature({
      sdkKey,
      sdkSecret,
      meetingNumber: parsed.data.meetingNumber,
      role: parsed.data.role,
      ttlSeconds,
    });
    res.json({ signature: result.signature, expiresAt: result.expiresAt });
  } catch (error) {
    console.error('[z-meet server] signing failed:', error);
    res.status(500).json({ error: 'Could not sign the meeting token.' });
  }
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.listen(port, () => {
  console.log(`[z-meet server] listening on http://127.0.0.1:${port}`);
});
