import { EventEmitter } from 'node:events';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { app, nativeTheme, WebContentsView, type BrowserWindow } from 'electron';
import type {
  JoinRequest,
  MeetingControl,
  MeetingRole,
  MeetingSession,
  Participant,
  SdkState,
  StartRequest,
} from '../../shared/types';
import { loadCredentials, type ZoomCredentials } from './credentials';
import { generateSignature } from './signature';

/**
 * Web Meeting SDK backend.
 *
 * Zoom's native Electron wrapper has to be compiled on Windows and shipped as
 * binaries, so Z-Meet hosts Zoom's official Meeting SDK for Web instead: a
 * local, loopback-only HTTP server serves the SDK assets and one meeting page,
 * and a WebContentsView is placed exactly where the app's meeting stage is.
 *
 * The SDK secret never leaves this process: the page receives a short-lived
 * signature, never the credentials.
 */

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.data': 'application/octet-stream',
  '.bin': 'application/octet-stream',
};

const EMPTY_SESSION: MeetingSession = {
  active: false,
  meetingNumber: null,
  topic: null,
  role: null,
  startedAt: null,
  selfId: null,
  audioMuted: false,
  videoOn: false,
  sharing: false,
  view: 'gallery',
  participants: [],
  chat: [],
};

export interface WebZoomOptions {
  appPath: string;
  userDataPath: string;
  resourcesPath: string;
  onState: (state: SdkState) => void;
  onSession: (session: MeetingSession) => void;
  getWindow: () => BrowserWindow | null;
}

interface PageConfig {
  sdkKey: string;
  signature: string;
  meetingNumber: string;
  password: string;
  displayName: string;
  role: MeetingRole;
  libPath: string;
  leaveUrl: string;
  theme: { accent: string; surface: string; text: string };
  error?: string;
}

export class WebZoomManager extends EventEmitter {
  private credentials: ZoomCredentials | null = null;
  private state: SdkState = {
    status: 'idle',
    sdkVersion: null,
    sdkSource: 'Zoom Meeting SDK for Web',
    message: null,
    detail: null,
    credentialsConfigured: false,
    lastError: null,
  };
  private session: MeetingSession = { ...EMPTY_SESSION };
  private server: Server | null = null;
  private origin: string | null = null;
  private view: WebContentsView | null = null;
  private bounds: { x: number; y: number; width: number; height: number } | null = null;
  private themeListener: (() => void) | null = null;
  private pending: PageConfig | null = null;
  private static readonly VERSION = '6.10.5';

  constructor(private readonly options: WebZoomOptions) {
    super();
  }

  describe(): SdkState {
    return { ...this.state };
  }

  sessionSnapshot(): MeetingSession {
    return { ...this.session, participants: [...this.session.participants] };
  }

  inspect(): SdkState {
    const { credentials, report } = loadCredentials([this.options.userDataPath, this.options.appPath]);
    this.credentials = credentials;
    if (!credentials) {
      this.setState({
        status: 'unconfigured',
        credentialsConfigured: false,
        message: report.reason,
        detail: 'Add ZOOM_SDK_KEY and ZOOM_SDK_SECRET to the app .env file (Client ID and Client Secret of the Meeting SDK app).',
      });
      return this.describe();
    }
    if (this.state.status === 'unconfigured' || this.state.status === 'unavailable') {
      this.setState({ status: 'ready', credentialsConfigured: true, message: null, detail: null, lastError: null });
    } else {
      this.setState({ credentialsConfigured: true });
    }
    return this.describe();
  }

  async initialize(): Promise<SdkState> {
    const state = this.inspect();
    if (state.status !== 'ready') return state;
    try {
      await this.ensureServer();
      this.setState({ status: 'ready', message: null, detail: `Meeting page served from ${this.origin}` });
    } catch (error) {
      this.fail('Could not start the local meeting host.', error);
    }
    return this.describe();
  }

  async join(request: JoinRequest): Promise<SdkState> {
    const inspected = this.inspect();
    if (inspected.status === 'unconfigured' || !this.credentials) return inspected;
    if (this.session.active) this.closeView();

    const meetingNumber = request.meetingNumber.replace(/\D/g, '');
    if (!/^\d{9,11}$/.test(meetingNumber)) {
      this.setState({ status: 'error', lastError: 'A meeting number has 9 to 11 digits.', message: 'That meeting number does not look right.' });
      return this.describe();
    }

    try {
      await this.ensureServer();
      const role: 0 | 1 = request.role === 'host' ? 1 : 0;
      const { signature } = generateSignature({
        sdkKey: this.credentials.sdkKey,
        sdkSecret: this.credentials.sdkSecret,
        meetingNumber,
        role,
        ttlSeconds: this.credentials.ttlSeconds,
      });
      this.pending = {
        sdkKey: this.credentials.sdkKey,
        signature,
        meetingNumber,
        password: request.password ?? '',
        displayName: request.displayName,
        role: request.role,
        libPath: '/sdk/lib',
        leaveUrl: `${this.origin}/page/left.html`,
        theme: { accent: '#39F27E', surface: '#0B0F0E', text: '#E8EFEA' },
      };
      this.setState({ status: 'joining', message: null, lastError: null });
      this.openView();
    } catch (error) {
      this.fail('Could not prepare the meeting.', error);
    }
    return this.describe();
  }

  async start(_request: StartRequest): Promise<SdkState> {
    // The Web SDK can join a meeting as host, but it cannot create one: that
    // needs Zoom's REST API. Z-Meet says so instead of faking a room.
    this.setState({
      status: 'error',
      lastError: 'Starting a new meeting needs Zoom\'s REST API, which is not connected.',
      message: 'Z-Meet can join meetings with the Web SDK, but creating one needs Zoom\'s REST API. Schedule it in Zoom, then join it here.',
    });
    return this.describe();
  }

  async control(control: MeetingControl): Promise<{ ok: boolean; error?: string }> {
    if (control.action === 'leave') {
      this.closeView();
      return { ok: true };
    }
    const view = this.view;
    if (!view) return { ok: false, error: 'No meeting is open.' };
    const command =
      control.action === 'toggle-audio'
        ? { type: 'mute', value: !this.session.audioMuted }
        : control.action === 'toggle-video'
          ? { type: 'video', value: !this.session.videoOn }
          : null;
    if (!command) {
      return {
        ok: false,
        error:
          control.action === 'set-view'
            ? 'Layout is switched in Zoom\'s own View menu.'
            : 'That control lives inside Zoom\'s own meeting view.',
      };
    }
    view.webContents.send('meeting:command', command);
    return { ok: true };
  }

  setVideoBounds(bounds: { x: number; y: number; width: number; height: number } | null): void {
    this.bounds = bounds;
    this.applyBounds();
  }

  /** Called by main once the app window exists, so a view can be re-attached. */
  attachToWindow(): void {
    if (this.view) this.applyBounds();
  }

  private openView(): void {
    const win = this.options.getWindow();
    if (!win || !this.origin) return;
    const view = new WebContentsView({
      webPreferences: {
        preload: join(__dirname, 'meeting-preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    this.view = view;
    win.contentView.addChildView(view);
    view.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    view.webContents.on('console-message', (_event, _level, message) => {
      console.log('[meeting-page]', message);
    });
    // Component View is the newer surface (Z-Meet draws its own toolbar) but it
    // is still being finished, so the shipped default stays the client view
    // until it matches. ZMEET_MEETING_UI=component opts in.
    const page = process.env.ZMEET_MEETING_UI === 'component' ? 'component.html' : 'meeting.html';
    void view.webContents.loadURL(`${this.origin}/page/${page}`);
    this.applyBounds();
    view.webContents.once('did-finish-load', () => this.applyTheme());

    // Development aid: ZMEET_MEETING_AUTOCLICK takes one label, or a comma
    // separated list of `Label@delayMs` pairs, and clicks each in turn.
    const autoClick = process.env.ZMEET_MEETING_AUTOCLICK;
    if (autoClick) {
      const clicks = autoClick
        .split(',')
        .map((entry) => {
          const [label = '', delay = '8000'] = entry.split('@');
          return { label: label.trim(), delay: Number(delay) };
        })
        .filter((entry) => entry.label.length > 0);
      for (const { label, delay } of clicks) {
        setTimeout(() => {
          const script = `(() => { const want = ${JSON.stringify(label)}; const all = [...document.querySelectorAll('button, [role="button"]')]; const b = all.find((x) => x.textContent.trim() === want) || all.find((x) => (x.getAttribute('aria-label') || '').toLowerCase().includes(want.toLowerCase())); if (b) { b.click(); return true; } return false; })()`;
          void view.webContents
            .executeJavaScript(script)
            .then((clicked: boolean) => console.log('[meeting-autoclick]', label, clicked))
            .catch((error: unknown) => console.error('[meeting-autoclick] failed', error));
        }, delay);
      }
    }

    // Development aid: ZMEET_MEETING_DEBUG_DUMP=<path> writes a compact map of
    // Zoom's meeting markup (rects, classes, texts) so the theme can target it.
    const debugDump = process.env.ZMEET_MEETING_DEBUG_DUMP;
    if (debugDump) {
      setTimeout(() => {
        const script = `(() => {
          const chain = (el) => { const out = []; let n = el; for (let i = 0; i < 6 && n && n.nodeType === 1; i += 1) { out.push(n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\\s+/).join('.') : '')); n = n.parentElement; } return out.join(' < '); };
          const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
          const roots = [...document.body.children].map((el) => ({ chain: chain(el), rect: rect(el) }));
          const ai = [...document.querySelectorAll('*')].filter((el) => el.children.length === 0 && /zoom ai|new home for/i.test(el.textContent || '')).slice(0, 6).map((el) => ({ text: (el.textContent || '').slice(0, 60), chain: chain(el), rect: rect(el) }));
          const names = [...document.querySelectorAll('*')].filter((el) => el.children.length === 0 && (el.textContent || '').trim() === 'Malek Mahmoud').map((el) => ({ chain: chain(el), rect: rect(el) }));
          const iframes = [...document.querySelectorAll('iframe')].map((f) => ({ src: f.src, rect: rect(f) }));
          const buttons = [...document.querySelectorAll('button, [role="button"], [aria-label]')].map((el) => ({ t: (el.textContent || '').trim().slice(0, 24), a: el.getAttribute('aria-label') || '', ti: el.getAttribute('title') || '', cls: (typeof el.className === 'string' ? el.className : '').slice(0, 40) })).filter((b) => b.a || b.t).slice(0, 60);
          const big = [...document.querySelectorAll('#zmmtg-root *')].map((el) => { const r = el.getBoundingClientRect(); return { el, r }; }).filter((x) => x.r.width * x.r.height > innerWidth * innerHeight * 0.35).map((x) => ({ chain: chain(x.el), rect: { x: Math.round(x.r.x), y: Math.round(x.r.y), w: Math.round(x.r.width), h: Math.round(x.r.height) }, bg: getComputedStyle(x.el).backgroundColor, pos: getComputedStyle(x.el).position, pad: getComputedStyle(x.el).padding })).slice(0, 24);
          return JSON.stringify({ size: { w: innerWidth, h: innerHeight }, roots, ai, names, iframes, big, buttons }, null, 1);
        })()`;
        void view.webContents
          .executeJavaScript(script)
          .then((dump: string) => {
            require('node:fs').writeFileSync(debugDump, dump);
            console.log('[meeting-dom-dump] wrote', debugDump);
          })
          .catch((error: unknown) => console.error('[meeting-dom-dump] failed', error));
      }, Number(process.env.ZMEET_MEETING_DEBUG_MS ?? 16000));
    }

    // Development aid: ZMEET_AUTOLEAVE_MS leaves the meeting cleanly after a
    // capture, so repeated verification runs do not leave stale participants.
    const autoLeave = Number(process.env.ZMEET_AUTOLEAVE_MS ?? 0);
    if (autoLeave > 0) {
      setTimeout(() => {
        void this.control({ action: 'leave' }).catch((error: unknown) =>
          console.warn('[meeting-autoleave] failed', error),
        );
      }, autoLeave);
    }

    const capturePath = process.env.ZMEET_MEETING_CAPTURE;
    if (capturePath) {
      setTimeout(() => {
        void view.webContents
          .capturePage()
          .then((image) => {
            require('node:fs').writeFileSync(capturePath, image.toPNG());
            console.log(`[meeting-capture] wrote ${capturePath}`);
          })
          .catch((error: unknown) => console.error('[meeting-capture] failed', error));
      }, Number(process.env.ZMEET_MEETING_CAPTURE_MS ?? 12000));
    }
  }

  private applyBounds(): void {
    const win = this.options.getWindow();
    if (!win || !this.view) return;
    const area = this.bounds ?? { x: 0, y: 64, width: win.getContentBounds().width, height: win.getContentBounds().height - 64 };
    this.view.setBounds({
      x: Math.round(area.x),
      y: Math.round(area.y),
      width: Math.max(320, Math.round(area.width)),
      height: Math.max(240, Math.round(area.height)),
    });
  }

  private applyTheme(): void {
    // Zoom owns the meeting markup, so the skin is a stylesheet of overrides.
    // It recolours and reshapes; Zoom's attribution, watermarks and legal
    // notices keep their place. The sheet carries both palettes and switches
    // on data-zmeet-theme, which follows the app's light/dark setting.
    const themePath = resolve(__dirname, 'meeting-view', 'theme.css');
    try {
      const css = readFileSync(themePath, 'utf8');
      void this.view?.webContents.insertCSS(css);
    } catch (error) {
      console.warn('[meeting-theme] could not load theme.css', error);
    }
    this.applyThemeMode();
    if (!this.themeListener) {
      this.themeListener = () => this.applyThemeMode();
      nativeTheme.on('updated', this.themeListener);
    }
  }

  /** The meeting view follows the app's light/dark setting. */
  private applyThemeMode(): void {
    const forced = process.env.ZMEET_THEME;
    const dark = forced ? forced === 'dark' : nativeTheme.shouldUseDarkColors;
    const mode = dark ? 'dark' : 'light';
    void this.view?.webContents
      .executeJavaScript(`document.documentElement.dataset.zmeetTheme = ${JSON.stringify(mode)}; true`)
      .catch((error: unknown) => console.warn('[meeting-theme] mode failed', error));
  }

  private closeView(): void {
    const win = this.options.getWindow();
    if (this.view) {
      try {
        win?.contentView.removeChildView(this.view);
        this.view.webContents.close();
      } catch {
        // The view may already be gone; closing twice is not an error.
      }
      this.view = null;
    }
    this.pending = null;
    this.session = { ...EMPTY_SESSION };
    this.options.onSession(this.sessionSnapshot());
    this.setState({ status: this.credentials ? 'ready' : 'unconfigured', message: null });
  }

  /** The page asks for its join payload exactly once. */
  takeConfig(): PageConfig {
    const config = this.pending ?? { error: 'No meeting was prepared.' };
    // The join payload carries a signed token: hand it over once.
    this.pending = null;
    return config as PageConfig;
  }

  handlePageEvent(payload: unknown): void {
    if (!payload || typeof payload !== 'object') return;
    const event = payload as { type?: string; message?: string; displayName?: string; participantId?: string; muted?: boolean; video?: boolean; sharing?: boolean };
    console.log('[meeting-event]', event.type, event.message ?? '');
    if (event.type === 'dom' && process.env.ZMEET_MEETING_DEBUG) {
      const html = (payload as { html?: string }).html ?? '';
      console.log('[meeting-dom]', html.slice(0, 20000));
    }
    switch (event.type) {
      case 'joining':
        this.setState({ status: 'joining', message: null });
        break;
      case 'joined':
        this.startSession(event.displayName ?? 'You');
        this.setState({ status: 'in-meeting', message: null, lastError: null });
        break;
      case 'left':
        this.closeView();
        break;
      case 'error':
        this.setState({ status: 'error', message: 'Zoom could not open the meeting.', lastError: event.message ?? 'Unknown SDK error' });
        break;
      case 'self': {
        this.session = { ...this.session, audioMuted: event.muted ?? this.session.audioMuted, videoOn: event.video ?? this.session.videoOn };
        this.options.onSession(this.sessionSnapshot());
        break;
      }
      case 'participants': {
        const names = Array.isArray((payload as { names?: string[] }).names) ? (payload as { names: string[] }).names : [];
        this.session = {
          ...this.session,
          participants: names.map((name, index) => ({
            id: `web-${index}`,
            displayName: name,
            role: 'participant',
            audio: 'unknown',
            video: false,
            speaking: false,
            isSelf: index === 0,
          })),
        };
        this.options.onSession(this.sessionSnapshot());
        break;
      }
      default:
        break;
    }
  }

  private startSession(displayName: string): void {
    this.session = {
      ...EMPTY_SESSION,
      active: true,
      meetingNumber: this.pending?.meetingNumber ?? null,
      topic: this.pending?.meetingNumber ? `Meeting ${this.pending.meetingNumber}` : null,
      role: this.pending?.role ?? 'participant',
      startedAt: new Date().toISOString(),
      selfId: 'self',
      participants: [
        {
          id: 'self',
          displayName,
          role: this.pending?.role ?? 'participant',
          audio: 'on',
          video: false,
          speaking: false,
          isSelf: true,
        } satisfies Participant,
      ],
    };
    this.options.onSession(this.sessionSnapshot());
  }

  private async ensureServer(): Promise<void> {
    if (this.server && this.origin) return;
    const pageRoot = resolve(__dirname, 'meeting-view');
    // One source of truth for the SDK assets: resources/zoom-sdk, produced by
    // scripts/copy-zoom-sdk.mjs. Packaged builds read it from the app's
    // resources folder; development reads the same folder in the repo.
    const sdkRoot = app.isPackaged
      ? resolve(this.options.resourcesPath, 'zoom-sdk')
      : resolve(this.options.appPath, 'resources', 'zoom-sdk');
    const server = createServer((req, res) => void this.serve(req, res, pageRoot, sdkRoot));
    await new Promise<void>((resolveListen, rejectListen) => {
      server.once('error', rejectListen);
      server.listen(0, '127.0.0.1', () => resolveListen());
    });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('The local meeting host did not get a port.');
    this.server = server;
    this.origin = `http://127.0.0.1:${address.port}`;
    this.setState({ sdkVersion: WebZoomManager.VERSION, sdkSource: 'Zoom Meeting SDK for Web' });
  }

  private async serve(req: IncomingMessage, res: ServerResponse, pageRoot: string, sdkRoot: string): Promise<void> {
    const url = new URL(req.url ?? '/', this.origin ?? 'http://127.0.0.1');
    const isSdk = url.pathname.startsWith('/sdk/');
    const relative = isSdk ? url.pathname.slice('/sdk'.length) : url.pathname.replace(/^\/page/, '');
    const root = isSdk ? sdkRoot : pageRoot;
    const filePath = resolve(join(root, relative === '/' ? 'meeting.html' : relative));
    if (!filePath.startsWith(root)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    try {
      const body = await readFile(filePath);
      const headers: Record<string, string> = {
        'content-type': MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
        'cache-control': 'no-store',
      };
      res.writeHead(200, headers).end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  }

  private fail(message: string, error: unknown): void {
    this.setState({ status: 'error', message, lastError: error instanceof Error ? error.message : String(error) });
  }

  private setState(patch: Partial<SdkState>): void {
    this.state = { ...this.state, ...patch };
    this.options.onState(this.describe());
  }
}
