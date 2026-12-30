import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ZMeetBridge } from '../../../shared/bridge';
import type {
  AppSettings,
  Bootstrap,
  Capability,
  JoinRequest,
  MeetingControl,
  MeetingRecord,
  MeetingSession,
  Profile,
  ScheduledMeeting,
  SdkState,
  StartRequest,
  ThemeMode,
} from '../../../shared/types';
import { getBridge } from '../lib/bridge';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  tone: 'default' | 'success' | 'error';
}

interface AppContextValue {
  bridge: ZMeetBridge | null;
  ready: boolean;
  fatalError: string | null;
  settings: AppSettings;
  profile: Profile;
  meetings: MeetingRecord[];
  scheduled: ScheduledMeeting[];
  sdk: SdkState;
  capabilities: Capability[];
  app: Bootstrap['app'] | null;
  session: MeetingSession | null;
  toasts: Toast[];
  updateSettings(patch: Partial<AppSettings>): Promise<void>;
  updateProfile(patch: Partial<Profile>): Promise<void>;
  scheduleMeeting(entry: Omit<ScheduledMeeting, 'id' | 'createdAt'>): Promise<ScheduledMeeting | null>;
  cancelScheduledMeeting(id: string): Promise<void>;
  clearHistory(): Promise<void>;
  refreshSdk(): Promise<SdkState | null>;
  initializeSdk(): Promise<SdkState | null>;
  joinMeeting(request: JoinRequest): Promise<{ ok: boolean; error?: string; state?: SdkState }>;
  startMeeting(request: StartRequest): Promise<{ ok: boolean; error?: string; state?: SdkState }>;
  control(control: MeetingControl): Promise<{ ok: boolean; error?: string }>;
  dismissSession(): void;
  notify(toast: Omit<Toast, 'id'>): void;
  dismissToast(id: string): void;
}

const EMPTY_SETTINGS: AppSettings = {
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

const EMPTY_SDK: SdkState = {
  status: 'idle',
  sdkVersion: null,
  sdkSource: null,
  message: 'Checking the Zoom SDK installation.',
  detail: null,
  credentialsConfigured: false,
  lastError: null,
};

const AppContext = createContext<AppContextValue | null>(null);

function prefersDark(): boolean {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
}

export function AppProvider({ children }: { children: ReactNode }): React.ReactElement {
  const [bridge, setBridge] = useState<ZMeetBridge | null>(null);
  const [ready, setReady] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(EMPTY_SETTINGS);
  const [profile, setProfile] = useState<Profile>({
    displayName: '',
    email: '',
    role: 'Host',
    timezone: 'Asia/Riyadh',
    avatarDataUrl: null,
    personalMeetingNumber: '',
    personalLink: '',
  });
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [scheduled, setScheduled] = useState<ScheduledMeeting[]>([]);
  const [sdk, setSdk] = useState<SdkState>(EMPTY_SDK);
  const [capabilities, setCapabilities] = useState<Capability[]>([]);
  const [appMeta, setAppMeta] = useState<Bootstrap['app'] | null>(null);
  const [session, setSession] = useState<MeetingSession | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const bridgeRef = useRef<ZMeetBridge | null>(null);

  const notify = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    setToasts((current) => [...current, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((entry) => entry.id !== id));
    }, toast.tone === 'error' ? 7000 : 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((entry) => entry.id !== id));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const active = await getBridge();
        if (cancelled) return;
        bridgeRef.current = active;
        setBridge(active);

        const bootstrap = await active.bootstrap();
        if (cancelled) return;
        if (!bootstrap.ok || !bootstrap.data) {
          throw new Error(bootstrap.error ?? 'Z-Meet could not load its settings.');
        }
        const data = bootstrap.data;
        setSettings(data.settings);
        setProfile(data.profile);
        setMeetings(data.meetings);
        setScheduled(data.scheduled);
        setSdk(data.sdk);
        setCapabilities(data.capabilities);
        setAppMeta(data.app);
        setReady(true);

        active.on.sdkState((state) => setSdk(state));
        active.on.session((next) => setSession(next.active ? next : null));
      } catch (error) {
        if (cancelled) return;
        setFatalError(error instanceof Error ? error.message : 'Z-Meet could not start.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Theme + motion are applied to the document and mirrored into the native shell.
  useEffect(() => {
    const apply = (): void => {
      const mode: ThemeMode = settings.theme;
      const dark = mode === 'dark' || (mode === 'system' && prefersDark());
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion);
    };
    apply();
    bridge?.system.applyTheme(settings.theme);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme, settings.reduceMotion, bridge]);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const active = bridgeRef.current;
      if (!active) return;
      const result = await active.updateSettings(patch);
      if (result.ok && result.data) {
        setSettings(result.data);
        if (patch.application?.launchAtLogin !== undefined) {
          active.system.applyLoginItem(result.data.application.launchAtLogin);
        }
      } else {
        notify({ title: 'Settings were not saved', description: result.error, tone: 'error' });
      }
    },
    [notify],
  );

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      const active = bridgeRef.current;
      if (!active) return;
      const result = await active.updateProfile(patch);
      if (result.ok && result.data) setProfile(result.data);
      else notify({ title: 'Profile was not saved', description: result.error, tone: 'error' });
    },
    [notify],
  );

  const scheduleMeeting = useCallback(
    async (entry: Omit<ScheduledMeeting, 'id' | 'createdAt'>) => {
      const active = bridgeRef.current;
      if (!active) return null;
      const result = await active.scheduleMeeting(entry);
      if (result.ok && result.data) {
        const created = result.data;
        setScheduled((current) => [...current, created].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
        return created;
      }
      notify({ title: 'Meeting was not scheduled', description: result.error, tone: 'error' });
      return null;
    },
    [notify],
  );

  const cancelScheduledMeeting = useCallback(
    async (id: string) => {
      const active = bridgeRef.current;
      if (!active) return;
      const result = await active.cancelScheduledMeeting(id);
      if (result.ok) setScheduled((current) => current.filter((entry) => entry.id !== id));
      else notify({ title: 'Could not remove the meeting', description: result.error, tone: 'error' });
    },
    [notify],
  );

  const clearHistory = useCallback(async () => {
    const active = bridgeRef.current;
    if (!active) return;
    const result = await active.clearHistory();
    if (result.ok) {
      setMeetings([]);
      notify({ title: 'Meeting history cleared', tone: 'success' });
    } else {
      notify({ title: 'Could not clear the history', description: result.error, tone: 'error' });
    }
  }, [notify]);

  const refreshSdk = useCallback(async () => {
    const active = bridgeRef.current;
    if (!active) return null;
    const result = await active.sdk.inspect();
    if (result.ok && result.data) {
      setSdk(result.data);
      return result.data;
    }
    notify({ title: 'Could not read the SDK status', description: result.error, tone: 'error' });
    return null;
  }, [notify]);

  const initializeSdk = useCallback(async () => {
    const active = bridgeRef.current;
    if (!active) return null;
    const result = await active.sdk.initialize();
    if (result.ok && result.data) {
      setSdk(result.data);
      if (result.data.lastError) notify({ title: 'Zoom SDK error', description: result.data.lastError, tone: 'error' });
      return result.data;
    }
    notify({ title: 'Could not initialize the SDK', description: result.error, tone: 'error' });
    return null;
  }, [notify]);

  const joinMeeting = useCallback(
    async (request: JoinRequest) => {
      const active = bridgeRef.current;
      if (!active) return { ok: false, error: 'The desktop bridge is unavailable.' };
      const result = await active.sdk.join(request);
      if (result.ok && result.data) {
        setSdk(result.data);
        if (result.data.status === 'in-meeting') return { ok: true, state: result.data };
        return { ok: false, error: result.data.lastError ?? result.data.message ?? 'Zoom did not start the meeting.', state: result.data };
      }
      return { ok: false, error: result.error ?? 'Zoom did not start the meeting.' };
    },
    [],
  );

  const startMeeting = useCallback(async (request: StartRequest) => {
    const active = bridgeRef.current;
    if (!active) return { ok: false, error: 'The desktop bridge is unavailable.' };
    const result = await active.sdk.start(request);
    if (result.ok && result.data) {
      setSdk(result.data);
      if (result.data.status === 'in-meeting') return { ok: true, state: result.data };
      return { ok: false, error: result.data.lastError ?? result.data.message ?? 'Zoom did not start the meeting.', state: result.data };
    }
    return { ok: false, error: result.error ?? 'Zoom did not start the meeting.' };
  }, []);

  const control = useCallback(
    async (command: MeetingControl) => {
      const active = bridgeRef.current;
      if (!active) return { ok: false, error: 'The desktop bridge is unavailable.' };
      const result = await active.sdk.control(command);
      if (result.ok && result.data) return result.data;
      return { ok: false, error: result.error ?? 'The action failed.' };
    },
    [],
  );

  const dismissSession = useCallback(() => setSession(null), []);

  const value = useMemo<AppContextValue>(
    () => ({
      bridge,
      ready,
      fatalError,
      settings,
      profile,
      meetings,
      scheduled,
      sdk,
      capabilities,
      app: appMeta,
      session,
      toasts,
      updateSettings,
      updateProfile,
      scheduleMeeting,
      cancelScheduledMeeting,
      clearHistory,
      refreshSdk,
      initializeSdk,
      joinMeeting,
      startMeeting,
      control,
      dismissSession,
      notify,
      dismissToast,
    }),
    [
      bridge,
      ready,
      fatalError,
      settings,
      profile,
      meetings,
      scheduled,
      sdk,
      capabilities,
      appMeta,
      session,
      toasts,
      updateSettings,
      updateProfile,
      scheduleMeeting,
      cancelScheduledMeeting,
      clearHistory,
      refreshSdk,
      initializeSdk,
      joinMeeting,
      startMeeting,
      control,
      dismissSession,
      notify,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
