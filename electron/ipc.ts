import { app, ipcMain, shell, type BrowserWindow } from 'electron';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { CHANNELS } from '../shared/channels';
import type {
  AppSettings,
  Bootstrap,
  JoinRequest,
  MeetingControl,
  MeetingRecord,
  MeetingSession,
  Profile,
  ScheduledMeeting,
  SdkState,
  StartRequest,
} from '../shared/types';
import type { MeetingsStore } from './store/meetingsStore';
import type { SettingsStore } from './store/settingsStore';

/** What the IPC layer needs from whichever Zoom backend is in use. */
export interface ZoomBackend {
  inspect(): SdkState;
  initialize(): Promise<SdkState>;
  join(request: JoinRequest): Promise<SdkState>;
  start(request: StartRequest): Promise<SdkState>;
  control(control: MeetingControl): Promise<{ ok: boolean; error?: string }>;
  setVideoBounds(bounds: { x: number; y: number; width: number; height: number } | null): void;
  describe(): SdkState;
  sessionSnapshot(): MeetingSession;
}

const themeSchema = z.enum(['dark', 'light', 'system']);

const settingsPatchSchema = z
  .object({
    theme: themeSchema.optional(),
    audioInputId: z.string().nullable().optional(),
    audioOutputId: z.string().nullable().optional(),
    videoInputId: z.string().nullable().optional(),
    mirrorPreview: z.boolean().optional(),
    joinWithAudio: z.boolean().optional(),
    joinWithVideo: z.boolean().optional(),
    hdVideo: z.boolean().optional(),
    reduceMotion: z.boolean().optional(),
    notifications: z
      .object({
        meetingReminders: z.boolean().optional(),
        reminderMinutes: z.number().int().min(0).max(60).optional(),
        joinLeaveSounds: z.boolean().optional(),
        chatMessages: z.boolean().optional(),
      })
      .partial()
      .optional(),
    privacy: z
      .object({
        storeMeetingHistory: z.boolean().optional(),
        clearHistoryOnQuit: z.boolean().optional(),
      })
      .partial()
      .optional(),
    application: z
      .object({
        launchAtLogin: z.boolean().optional(),
        confirmLeave: z.boolean().optional(),
      })
      .partial()
      .optional(),
  })
  .strict();

const profilePatchSchema = z
  .object({
    displayName: z.string().trim().min(1).max(64).optional(),
    email: z.string().trim().max(120).optional(),
    role: z.string().trim().max(40).optional(),
    timezone: z.string().trim().max(64).optional(),
    avatarDataUrl: z.string().max(2_000_000).nullable().optional(),
    personalMeetingNumber: z.string().trim().max(20).optional(),
    personalLink: z.string().trim().max(200).optional(),
  })
  .strict();

const meetingRecordSchema = z.object({
  meetingNumber: z.string().regex(/^\d{9,11}$/),
  topic: z.string().max(120),
  role: z.enum(['host', 'participant']),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  durationSeconds: z.number().int().min(0),
  participantCount: z.number().int().min(0),
  participants: z.array(z.string().max(64)).max(300).optional(),
});

const scheduledSchema = z.object({
  topic: z.string().trim().min(1).max(120),
  meetingNumber: z.string().regex(/^\d{9,11}$/),
  password: z.string().max(32),
  startsAt: z.string(),
  durationMinutes: z.number().int().min(5).max(600),
});

const joinSchema = z.object({
  meetingNumber: z.string().regex(/^\d{9,11}$/),
  password: z.string().max(32),
  displayName: z.string().trim().min(1).max(64),
  role: z.enum(['host', 'participant']),
  withAudio: z.boolean(),
  withVideo: z.boolean(),
});

const startSchema = z.object({
  topic: z.string().trim().max(120),
  displayName: z.string().trim().min(1).max(64),
  withVideo: z.boolean(),
});

const controlSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('toggle-audio') }),
  z.object({ action: z.literal('toggle-video') }),
  z.object({ action: z.literal('toggle-share') }),
  z.object({ action: z.literal('set-view'), view: z.enum(['gallery', 'speaker']) }),
  z.object({ action: z.literal('mute-all') }),
  z.object({ action: z.literal('mute-participant'), participantId: z.string() }),
  z.object({ action: z.literal('send-chat'), text: z.string().max(4000) }),
  z.object({ action: z.literal('leave') }),
]);

const boundsSchema = z
  .object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() })
  .nullable();

export interface IpcDeps {
  settings: SettingsStore;
  meetings: MeetingsStore;
  zoom: ZoomBackend;
  getWindow: () => BrowserWindow | null;
  appMeta: Bootstrap['app'];
  capabilities: Bootstrap['capabilities'];
}

/** Wraps a handler so a thrown validation error becomes a typed failure, not a crashed renderer. */
function safe<R>(handler: (args: any) => R | Promise<R>) {
  return async (_event: Electron.IpcMainInvokeEvent, args: unknown) => {
    try {
      return { ok: true, data: await handler(args) };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected error';
      console.error('[ipc] handler failed:', error);
      return { ok: false, error: message };
    }
  };
}

export function registerIpc(deps: IpcDeps): void {
  const { settings, meetings, zoom, getWindow } = deps;

  ipcMain.handle(
    CHANNELS.bootstrap,
    safe(() => ({
      settings: settings.getSettings(),
      profile: settings.getProfile(),
      meetings: meetings.list().meetings,
      scheduled: meetings.list().scheduled,
      sdk: zoom.describe(),
      capabilities: deps.capabilities,
      app: deps.appMeta,
    })),
  );

  ipcMain.handle(
    CHANNELS.settingsUpdate,
    safe((patch) => settings.updateSettings(settingsPatchSchema.parse(patch) as Partial<AppSettings>)),
  );
  ipcMain.handle(CHANNELS.settingsReset, safe(() => settings.reset()));
  ipcMain.handle(
    CHANNELS.profileUpdate,
    safe((patch) => settings.updateProfile(profilePatchSchema.parse(patch) as Partial<Profile>)),
  );

  ipcMain.handle(
    CHANNELS.meetingAdd,
    safe((record) => {
      const parsed = meetingRecordSchema.parse(record);
      if (!settings.getSettings().privacy.storeMeetingHistory) return null;
      return meetings.addMeeting(parsed as Omit<MeetingRecord, 'id'>);
    }),
  );
  ipcMain.handle(
    CHANNELS.meetingUpdate,
    safe(({ id, patch }) => meetings.updateMeeting(id, patch as Partial<MeetingRecord>)),
  );
  ipcMain.handle(
    CHANNELS.scheduledAdd,
    safe((entry) => meetings.addScheduled(scheduledSchema.parse(entry) as Omit<ScheduledMeeting, 'id' | 'createdAt'>)),
  );
  ipcMain.handle(CHANNELS.scheduledRemove, safe(({ id }) => meetings.removeScheduled(id)));
  ipcMain.handle(CHANNELS.historyClear, safe(() => meetings.clearHistory()));

  // Writes a .env template next to the app's settings and opens that folder.
  // The secret is typed by the user into that file; it never passes through
  // the renderer or the clipboard.
  ipcMain.handle(
    CHANNELS.credentialsSetup,
    safe(async () => {
      const folder = app.getPath('userData');
      const file = join(folder, '.env');
      let created = false;
      if (!existsSync(file)) {
        writeFileSync(
          file,
          [
            '# Zoom Meeting SDK credentials.',
            '# Client ID and Client Secret: Zoom App Marketplace > your app > Basic information.',
            'ZOOM_SDK_KEY=',
            'ZOOM_SDK_SECRET=',
            'ZOOM_SIGNATURE_TTL=7200',
            '',
          ].join('\n'),
          'utf8',
        );
        created = true;
      }
      await shell.openPath(folder);
      return { folder, created };
    }),
  );

  ipcMain.handle(CHANNELS.sdkInspect, safe(() => zoom.inspect()));
  ipcMain.handle(CHANNELS.sdkInitialize, safe(() => zoom.initialize()));
  ipcMain.handle(CHANNELS.sdkJoin, safe((request) => zoom.join(joinSchema.parse(request))));
  ipcMain.handle(CHANNELS.sdkStart, safe((request) => zoom.start(startSchema.parse(request))));
  ipcMain.handle(CHANNELS.sdkControl, safe((control) => zoom.control(controlSchema.parse(control) as MeetingControl)));
  ipcMain.handle(
    CHANNELS.sdkVideoBounds,
    safe((bounds) => zoom.setVideoBounds(boundsSchema.parse(bounds))),
  );

  ipcMain.handle(CHANNELS.windowMinimize, safe(() => getWindow()?.minimize()));
  ipcMain.handle(CHANNELS.windowToggleMaximize, safe(() => {
    const win = getWindow();
    if (!win) return;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  }));
  ipcMain.handle(CHANNELS.windowClose, safe(() => getWindow()?.close()));

  ipcMain.handle(
    CHANNELS.openExternal,
    safe(async ({ url }) => {
      const parsed = new URL(url);
      if (!['https:', 'mailto:'].includes(parsed.protocol)) throw new Error('Only https and mailto links open externally.');
      await shell.openExternal(parsed.toString());
    }),
  );
}
