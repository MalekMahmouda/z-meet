import type { ZMeetBridge } from '../../../shared/bridge';
import type {
  AppSettings,
  Bootstrap,
  BridgeResult,
  MeetingSession,
  Profile,
  ScheduledMeeting,
  SdkState,
  UpdateState,
} from '../../../shared/types';
import { CAPABILITIES } from '../../../shared/capabilities';

/**
 * Development-only stand-in for the Electron preload bridge.
 *
 * It exists so the renderer can be reviewed in a plain browser (`vite dev`).
 * The app shows a "Preview mode" badge whenever it is active, and production
 * builds never load it. It never pretends the Zoom SDK is installed.
 */

const ok = <T>(data: T): BridgeResult<T> => ({ ok: true, data });

const settings: AppSettings = {
  theme: 'dark',
  audioInputId: null,
  audioOutputId: null,
  videoInputId: null,
  mirrorPreview: true,
  joinWithAudio: true,
  joinWithVideo: true,
  hdVideo: true,
  reduceMotion: false,
  notifications: { meetingReminders: true, reminderMinutes: 10, joinLeaveSounds: true, chatMessages: true },
  privacy: { storeMeetingHistory: true, clearHistoryOnQuit: false },
  application: { launchAtLogin: false, confirmLeave: true },
};

const profile: Profile = {
  displayName: 'Malek Mahmoud',
  email: '',
  role: 'Host',
  timezone: 'Asia/Riyadh',
  avatarDataUrl: null,
  personalMeetingNumber: '8427362917',
  personalLink: 'https://zoom.us/j/8427362917',
};

const sdk: SdkState = {
  // Preview only: lets the in-meeting UI be reviewed in a browser. The real
  // app reports the true loader state and never fakes a Zoom session.
  status: 'ready',
  sdkVersion: '7.1.5 (preview)',
  sdkSource: 'preview bridge',
  message: 'Preview bridge: the in-meeting UI is simulated for design review. No Zoom session exists.',
  detail: 'bundled with the app: not found\nuser data folder: not found',
  credentialsConfigured: false,
  lastError: null,
};

let session: MeetingSession | null = null;
const sessionListeners = new Set<(session: MeetingSession) => void>();
const sdkListeners = new Set<(state: SdkState) => void>();

function emit(next: MeetingSession): void {
  session = next;
  sessionListeners.forEach((listener) => listener(next));
}

const now = Date.now();
const bootstrap: Bootstrap = {
  settings,
  profile,
  meetings: [
    {
      id: 'preview-1',
      meetingNumber: '8427362917',
      topic: 'Design review',
      role: 'host',
      startedAt: new Date(now - 1000 * 60 * 90).toISOString(),
      endedAt: new Date(now - 1000 * 60 * 30).toISOString(),
      durationSeconds: 3600,
      participantCount: 6,
    },
  ],
  scheduled: [
    {
      id: 'preview-s1',
      topic: 'Weekly review',
      meetingNumber: '8427362917',
      password: '',
      startsAt: new Date(now + 1000 * 60 * 45).toISOString(),
      durationMinutes: 30,
      createdAt: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
    },
  ],
  sdk,
  capabilities: CAPABILITIES,
  app: { version: '1.0.0', platform: 'win32', isPackaged: false, electronVersion: 'preview' },
};

export function createPreviewBridge(): ZMeetBridge {
  return {
    bootstrap: async () => ok(bootstrap),
    updateSettings: async (patch) => ok({ ...settings, ...patch }),
    resetSettings: async () => ok(settings),
    updateProfile: async (patch) => ok({ ...profile, ...patch }),
    addMeetingRecord: async () => ok(null),
    updateMeetingRecord: async () => ok(null),
    scheduleMeeting: async (entry) =>
      ok({ ...entry, id: `preview-${Date.now()}`, createdAt: new Date().toISOString() } as ScheduledMeeting),
    cancelScheduledMeeting: async () => ok(true),
    clearHistory: async () => ok(undefined),
    sdk: {
      setupCredentials: async () => ok({ folder: '(preview)', created: false }),
      inspect: async () => {
        sdkListeners.forEach((listener) => listener(sdk));
        return ok(sdk);
      },
      initialize: async () => ok(sdk),
      join: async (request) => {
        const started: MeetingSession = {
          active: true,
          meetingNumber: request.meetingNumber,
          topic: 'Preview meeting',
          role: request.role,
          startedAt: new Date().toISOString(),
          selfId: '1',
          audioMuted: !request.withAudio,
          videoOn: request.withVideo,
          sharing: false,
          view: 'gallery',
          participants: [
            {
              id: '1',
              displayName: request.displayName,
              role: request.role === 'host' ? 'host' : 'participant',
              audio: request.withAudio ? 'on' : 'muted',
              video: request.withVideo,
              speaking: false,
              isSelf: true,
            },
            { id: '2', displayName: 'Aisha Rahman', role: 'participant', audio: 'muted', video: true, speaking: false, isSelf: false },
            { id: '3', displayName: 'Daniel Okafor', role: 'participant', audio: 'on', video: true, speaking: true, isSelf: false },
          ],
          chat: [],
        };
        emit(started);
        return ok({ ...sdk, status: 'in-meeting' });
      },
      start: async () => ok(sdk),
      control: async (control) => {
        if (!session) return ok({ ok: false, error: 'No active meeting.' });
        if (control.action === 'leave') {
          emit({ ...session, active: false });
          return ok({ ok: true });
        }
        if (control.action === 'toggle-audio') emit({ ...session, audioMuted: !session.audioMuted });
        if (control.action === 'toggle-video') emit({ ...session, videoOn: !session.videoOn });
        if (control.action === 'toggle-share') emit({ ...session, sharing: !session.sharing });
        if (control.action === 'set-view') emit({ ...session, view: control.view });
        if (control.action === 'send-chat') {
          emit({
            ...session,
            chat: [
              ...session.chat,
              { id: `c-${Date.now()}`, senderId: '1', senderName: 'You', text: control.text, at: new Date().toISOString(), to: null },
            ],
          });
        }
        return ok({ ok: true });
      },
      setVideoBounds: async () => ok(undefined),
    },
    window: {
      minimize: async () => ok(undefined),
      toggleMaximize: async () => ok(undefined),
      close: async () => ok(undefined),
    },
    updates: {
    check: async () => ({ ok: true, data: { status: 'disabled', currentVersion: '0.0.0-preview', message: 'Updates are checked in the installed app.' } }),
    install: async () => ({ ok: true }),
  },
  system: {
      openExternal: async () => ok(undefined),
      applyTheme: () => undefined,
      applyLoginItem: () => undefined,
    },
    on: {
    updateState: (_listener: (state: UpdateState) => void) => () => undefined,
      sdkState: (listener) => {
        sdkListeners.add(listener);
        return () => sdkListeners.delete(listener);
      },
      session: (listener) => {
        sessionListeners.add(listener);
        return () => sessionListeners.delete(listener);
      },
      windowState: () => () => undefined,
    },
    meta: { platform: 'preview', electron: 'preview' },
  };
}
