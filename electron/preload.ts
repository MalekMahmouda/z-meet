import { contextBridge, ipcRenderer } from 'electron';
import { CHANNELS, EVENTS } from '../shared/channels';
import type { ZMeetBridge } from '../shared/bridge';
import type {
  AppSettings,
  Bootstrap,
  BridgeResult,
  JoinRequest,
  MeetingControl,
  MeetingRecord,
  MeetingSession,
  Profile,
  ScheduledMeeting,
  SdkState,
  StartRequest,
  UpdateState,
} from '../shared/types';

const invoke = <T>(channel: string, payload?: unknown): Promise<BridgeResult<T>> =>
  ipcRenderer.invoke(channel, payload) as Promise<BridgeResult<T>>;

function subscribe<T>(channel: string, listener: (payload: T) => void): () => void {
  const handler = (_event: Electron.IpcRendererEvent, payload: T): void => listener(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

const api: ZMeetBridge = {
  bootstrap: () => invoke<Bootstrap>(CHANNELS.bootstrap),
  updateSettings: (patch: Partial<AppSettings>) => invoke<AppSettings>(CHANNELS.settingsUpdate, patch),
  resetSettings: () => invoke<AppSettings>(CHANNELS.settingsReset),
  updateProfile: (patch: Partial<Profile>) => invoke<Profile>(CHANNELS.profileUpdate, patch),
  addMeetingRecord: (record: Omit<MeetingRecord, 'id'>) => invoke<MeetingRecord | null>(CHANNELS.meetingAdd, record),
  updateMeetingRecord: (id: string, patch: Partial<MeetingRecord>) =>
    invoke<MeetingRecord | null>(CHANNELS.meetingUpdate, { id, patch }),
  scheduleMeeting: (entry: Omit<ScheduledMeeting, 'id' | 'createdAt'>) =>
    invoke<ScheduledMeeting>(CHANNELS.scheduledAdd, entry),
  cancelScheduledMeeting: (id: string) => invoke<boolean>(CHANNELS.scheduledRemove, { id }),
  clearHistory: () => invoke<void>(CHANNELS.historyClear),
  sdk: {
    setupCredentials: () => invoke<{ folder: string; created: boolean }>(CHANNELS.credentialsSetup),
    inspect: () => invoke<SdkState>(CHANNELS.sdkInspect),
    initialize: () => invoke<SdkState>(CHANNELS.sdkInitialize),
    join: (request: JoinRequest) => invoke<SdkState>(CHANNELS.sdkJoin, request),
    start: (request: StartRequest) => invoke<SdkState>(CHANNELS.sdkStart, request),
    control: (control: MeetingControl) => invoke<{ ok: boolean; error?: string }>(CHANNELS.sdkControl, control),
    setVideoBounds: (bounds: { x: number; y: number; width: number; height: number } | null) =>
      invoke<void>(CHANNELS.sdkVideoBounds, bounds),
  },
  window: {
    minimize: () => invoke<void>(CHANNELS.windowMinimize),
    toggleMaximize: () => invoke<void>(CHANNELS.windowToggleMaximize),
    close: () => invoke<void>(CHANNELS.windowClose),
  },
  updates: {
    check: () => invoke<UpdateState>(CHANNELS.updateCheck),
    install: () => invoke<void>(CHANNELS.updateInstall),
  },
  system: {
    openExternal: (url: string) => invoke<void>(CHANNELS.openExternal, { url }),
    applyTheme: (theme: AppSettings['theme']) => ipcRenderer.send('app:apply-theme', theme),
    applyLoginItem: (enabled: boolean) => ipcRenderer.send('app:apply-login-item', enabled),
  },
  on: {
    sdkState: (listener: (state: SdkState) => void) => subscribe<SdkState>(EVENTS.sdkState, listener),
    session: (listener: (session: MeetingSession) => void) => subscribe<MeetingSession>(EVENTS.session, listener),
    updateState: (listener: (state: UpdateState) => void) => subscribe<UpdateState>(EVENTS.updateState, listener),
    windowState: (listener: (state: { maximized: boolean }) => void) =>
      subscribe<{ maximized: boolean }>(EVENTS.windowState, listener),
  },
  meta: {
    platform: process.platform,
    electron: process.versions.electron ?? '',
  },
};

contextBridge.exposeInMainWorld('zmeet', api);
