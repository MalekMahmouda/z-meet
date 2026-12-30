import type {
  UpdateState,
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
} from './types';

/** The API the preload script exposes on `window.zmeet`. */
export interface ZMeetBridge {
  bootstrap(): Promise<BridgeResult<Bootstrap>>;
  updateSettings(patch: Partial<AppSettings>): Promise<BridgeResult<AppSettings>>;
  resetSettings(): Promise<BridgeResult<AppSettings>>;
  updateProfile(patch: Partial<Profile>): Promise<BridgeResult<Profile>>;
  addMeetingRecord(record: Omit<MeetingRecord, 'id'>): Promise<BridgeResult<MeetingRecord | null>>;
  updateMeetingRecord(id: string, patch: Partial<MeetingRecord>): Promise<BridgeResult<MeetingRecord | null>>;
  scheduleMeeting(entry: Omit<ScheduledMeeting, 'id' | 'createdAt'>): Promise<BridgeResult<ScheduledMeeting>>;
  cancelScheduledMeeting(id: string): Promise<BridgeResult<boolean>>;
  clearHistory(): Promise<BridgeResult<void>>;
  sdk: {
    setupCredentials(): Promise<BridgeResult<{ folder: string; created: boolean }>>;
    inspect(): Promise<BridgeResult<SdkState>>;
    initialize(): Promise<BridgeResult<SdkState>>;
    join(request: JoinRequest): Promise<BridgeResult<SdkState>>;
    start(request: StartRequest): Promise<BridgeResult<SdkState>>;
    control(control: MeetingControl): Promise<BridgeResult<{ ok: boolean; error?: string }>>;
    setVideoBounds(bounds: { x: number; y: number; width: number; height: number } | null): Promise<BridgeResult<void>>;
  };
  window: {
    minimize(): Promise<BridgeResult<void>>;
    toggleMaximize(): Promise<BridgeResult<void>>;
    close(): Promise<BridgeResult<void>>;
  };
  updates: {
    check(): Promise<BridgeResult<UpdateState>>;
    install(): Promise<BridgeResult<void>>;
  };
  system: {
    openExternal(url: string): Promise<BridgeResult<void>>;
    applyTheme(theme: AppSettings['theme']): void;
    applyLoginItem(enabled: boolean): void;
  };
  on: {
    sdkState(listener: (state: SdkState) => void): () => void;
    session(listener: (session: MeetingSession) => void): () => void;
    updateState(listener: (state: UpdateState) => void): () => void;
    windowState(listener: (state: { maximized: boolean }) => void): () => void;
  };
  meta: { platform: string; electron: string };
}
