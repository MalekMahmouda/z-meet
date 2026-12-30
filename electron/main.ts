import { app, BrowserWindow, ipcMain, nativeTheme, Notification, session } from 'electron';
import { join } from 'node:path';
import { CHANNELS, EVENTS } from '../shared/channels';
import { CAPABILITIES } from '../shared/capabilities';
import type { MeetingSession, ScheduledMeeting, SdkState } from '../shared/types';
import { registerIpc } from './ipc';
import { Updater } from './updater';
import { applySecurityPolicy } from './security';
import { MeetingsStore } from './store/meetingsStore';
import { SettingsStore } from './store/settingsStore';
import { WebZoomManager } from './zoom/webZoom';

const DEV_URL = process.env.VITE_DEV_SERVER_URL ?? null;

let updater: Updater | null = null;
const isDev = Boolean(DEV_URL);

let mainWindow: BrowserWindow | null = null;
let settingsStore: SettingsStore;
let meetingsStore: MeetingsStore;
let zoomManager: WebZoomManager;
let currentRecordId: string | null = null;
let sessionStartedAt: number | null = null;
const notifiedMeetings = new Set<string>();

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 720,
    show: false,
    frame: false,
    backgroundColor: '#070A09',
    title: 'Z-Meet',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: true,
    },
  });

  applySecurityPolicy(win, isDev ? 'http://localhost:5273' : 'file://');

  win.once('ready-to-show', () => {
    win.show();
    // Development aid: ZMEET_CAPTURE=<path> writes a PNG of the rendered window
    // once and exits, used to review the real Electron build on a headless box.
    const capturePath = process.env.ZMEET_CAPTURE;
    if (capturePath) {
      setTimeout(() => {
        void win.webContents
          .capturePage()
          .then((image) => {
            require('node:fs').writeFileSync(capturePath, image.toPNG());
            console.log(`[capture] wrote ${capturePath}`);
            app.quit();
          })
          .catch((error: unknown) => {
            console.error('[capture] failed', error);
            app.quit();
          });
      }, 4000);
    }
  });
  win.on('maximize', () => win.webContents.send(EVENTS.windowState, { maximized: true }));
  win.on('unmaximize', () => win.webContents.send(EVENTS.windowState, { maximized: false }));

  if (DEV_URL) {
    void win.loadURL(DEV_URL);
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    void win.loadFile(join(__dirname, '..', 'dist', 'index.html'));
  }

  return win;
}

function pushSdkState(state: SdkState): void {
  mainWindow?.webContents.send(EVENTS.sdkState, state);
}

function pushSession(session: MeetingSession): void {
  mainWindow?.webContents.send(EVENTS.session, session);
}

/** Records a meeting in the local history when the session starts and closes it on leave. */
function trackMeetingHistory(session: MeetingSession): void {
  const privacy = settingsStore.getSettings().privacy;
  if (session.active && !currentRecordId && privacy.storeMeetingHistory) {
    sessionStartedAt = Date.now();
    const record = meetingsStore.addMeeting({
      meetingNumber: session.meetingNumber ?? '',
      topic: session.topic ?? `Meeting ${session.meetingNumber ?? ''}`.trim(),
      role: session.role ?? 'participant',
      startedAt: session.startedAt ?? new Date().toISOString(),
      endedAt: null,
      durationSeconds: 0,
      participantCount: session.participants.length,
    });
    currentRecordId = record.id;
    return;
  }

  if (!session.active && currentRecordId) {
    const duration = sessionStartedAt ? Math.max(0, Math.round((Date.now() - sessionStartedAt) / 1000)) : 0;
    meetingsStore.updateMeeting(currentRecordId, {
      endedAt: new Date().toISOString(),
      durationSeconds: duration,
      participantCount: session.participants.length,
      participants: session.participants.filter((p) => !p.isSelf).map((p) => p.displayName).slice(0, 300),
    });
    currentRecordId = null;
    sessionStartedAt = null;
  }
}

/** Local reminders for meetings scheduled inside Z-Meet. */
function startReminderLoop(): void {
  setInterval(() => {
    const { notifications } = settingsStore.getSettings();
    if (!notifications.meetingReminders) return;
    const now = Date.now();
    const upcoming = meetingsStore.list().scheduled as ScheduledMeeting[];
    for (const meeting of upcoming) {
      if (notifiedMeetings.has(meeting.id)) continue;
      const startsAt = new Date(meeting.startsAt).getTime();
      if (Number.isNaN(startsAt)) continue;
      const windowMs = notifications.reminderMinutes * 60_000;
      if (startsAt - now <= windowMs && startsAt - now > -60_000) {
        notifiedMeetings.add(meeting.id);
        if (Notification.isSupported()) {
          new Notification({
            title: meeting.topic,
            body: `Starts in ${Math.max(0, Math.round((startsAt - now) / 60_000))} minutes - ${meeting.meetingNumber}`,
          }).show();
        }
      }
    }
  }, 30_000).unref();
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    const userData = app.getPath('userData');
    settingsStore = new SettingsStore(join(userData, 'settings.json'));
    meetingsStore = new MeetingsStore(join(userData, 'meetings.json'));

    zoomManager = new WebZoomManager({
      resourcesPath: process.resourcesPath,
      userDataPath: userData,
      appPath: app.getAppPath(),
      getWindow: () => mainWindow,
      onState: pushSdkState,
      onSession: (session) => {
        pushSession(session);
        trackMeetingHistory(session);
      },
    });
    zoomManager.inspect();

    mainWindow = createWindow();

    // The meeting page asks for its signed join payload and reports back here.
    ipcMain.handle('meeting:config', () => zoomManager.takeConfig());
    ipcMain.on('meeting:event', (_event, payload: unknown) => zoomManager.handlePageEvent(payload));

    // Auto-update: the packaged app checks the GitHub release it was built
    // from, verifies the sha512 in latest.yml and installs on restart.
    updater = new Updater((state) => {
      mainWindow?.webContents.send(EVENTS.updateState, state);
    });
    ipcMain.handle(CHANNELS.updateCheck, async () => {
      const current = updater;
      if (!current) return { ok: false, error: 'The updater is not ready.' };
      return { ok: true, data: await current.check() };
    });
    ipcMain.handle(CHANNELS.updateInstall, async () => {
      updater?.install();
      return { ok: true };
    });

    registerIpc({
      settings: settingsStore,
      meetings: meetingsStore,
      zoom: zoomManager,
      getWindow: () => mainWindow,
      appMeta: {
        version: app.getVersion(),
        platform: process.platform,
        isPackaged: app.isPackaged,
        electronVersion: process.versions.electron ?? '',
      },
      capabilities: CAPABILITIES,
    });

    updater?.init();

    // Development aid: ZMEET_AUTOJOIN=<meeting number> opens a meeting at
    // startup so the meeting view can be checked on a headless box.
    const autoJoin = process.env.ZMEET_AUTOJOIN;
    if (autoJoin) {
      setTimeout(() => {
        void zoomManager.join({
          meetingNumber: autoJoin,
          password: process.env.ZMEET_AUTOJOIN_PASS ?? '',
          displayName: process.env.ZMEET_AUTOJOIN_NAME ?? 'Z-Meet test',
          role: (process.env.ZMEET_AUTOJOIN_ROLE as 'host' | 'participant' | undefined) ?? 'participant',
          withAudio: false,
          withVideo: false,
        });
      }, 1500);
    }

    const theme = settingsStore.getSettings().theme;
    nativeTheme.themeSource = theme === 'system' ? 'system' : theme;

    ipcMain.on('app:apply-theme', (_event, value: string) => {
      if (value === 'dark' || value === 'light' || value === 'system') nativeTheme.themeSource = value;
    });

    ipcMain.on('app:apply-login-item', (_event, enabled: boolean) => {
      app.setLoginItemSettings({ openAtLogin: Boolean(enabled), openAsHidden: true });
    });

    startReminderLoop();

    // Only the meeting view served from our own loopback server may ask for
    // the camera, the microphone or the screen. Everything else is denied.
    session.defaultSession.setPermissionRequestHandler((contents, permission, callback) => {
      const url = contents.getURL();
      const fromMeetingView = /^https?:\/\/127\.0\.0\.1:/.test(url);
      const mediaPermission =
        permission === 'media' ||
        permission === ('display-capture' as string) ||
        permission === ('audioCapture' as string) ||
        permission === ('videoCapture' as string);
      callback(fromMeetingView && mediaPermission);
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) mainWindow = createWindow();
    });
  });

  app.on('before-quit', () => {
    if (settingsStore.getSettings().privacy.clearHistoryOnQuit) meetingsStore.clearHistory();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
