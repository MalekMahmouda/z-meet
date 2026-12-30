/**
 * Shared contract between the Electron main process, the preload bridge and the
 * React renderer. Everything here is plain data: no functions, no classes, so
 * it survives the IPC boundary unchanged.
 */

export type ThemeMode = 'dark' | 'light' | 'system';
export type NavSection = 'home' | 'meetings' | 'contacts' | 'settings' | 'profile' | 'about';
export type MeetingRole = 'host' | 'participant';
export type MeetingView = 'gallery' | 'speaker';

export interface NotificationSettings {
  meetingReminders: boolean;
  reminderMinutes: number;
  joinLeaveSounds: boolean;
  chatMessages: boolean;
}

export interface PrivacySettings {
  storeMeetingHistory: boolean;
  clearHistoryOnQuit: boolean;
}

export interface ApplicationSettings {
  launchAtLogin: boolean;
  confirmLeave: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  reduceMotion: boolean;
  audioInputId: string | null;
  audioOutputId: string | null;
  videoInputId: string | null;
  mirrorPreview: boolean;
  joinWithAudio: boolean;
  joinWithVideo: boolean;
  hdVideo: boolean;
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  application: ApplicationSettings;
}

export interface Profile {
  displayName: string;
  email: string;
  role: string;
  timezone: string;
  avatarDataUrl: string | null;
  personalMeetingNumber: string;
  personalLink: string;
}

export interface MeetingRecord {
  id: string;
  meetingNumber: string;
  topic: string;
  role: MeetingRole;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  participantCount: number;
  /** Display names seen in the meeting, used to build the local contacts list. */
  participants?: string[];
}

export interface ScheduledMeeting {
  id: string;
  topic: string;
  meetingNumber: string;
  password: string;
  startsAt: string;
  durationMinutes: number;
  createdAt: string;
}

/** Coarse SDK lifecycle state, mirrored in the UI exactly as reported. */
export type SdkStatus =
  | 'unavailable'
  | 'unconfigured'
  | 'idle'
  | 'initializing'
  | 'authorizing'
  | 'ready'
  | 'joining'
  | 'in-meeting'
  | 'error';

export interface SdkState {
  status: SdkStatus;
  /** Version string reported by the wrapper, when it can be read. */
  sdkVersion: string | null;
  /** Where the native module was loaded from ('bundled', 'node_modules', ...). */
  sdkSource: string | null;
  /** Human readable explanation for the current status. */
  message: string | null;
  /** Extra technical detail (loader path, SDK error code, ...). */
  detail: string | null;
  credentialsConfigured: boolean;
  lastError: string | null;
}

export type CapabilitySupport = 'supported' | 'partial' | 'unsupported';

export interface Capability {
  id: string;
  label: string;
  group: 'meeting' | 'audio-video' | 'collaboration' | 'host' | 'account';
  support: CapabilitySupport;
  note: string;
}

export interface Participant {
  id: string;
  displayName: string;
  role: 'host' | 'cohost' | 'participant';
  audio: 'on' | 'muted' | 'unknown';
  video: boolean;
  speaking: boolean;
  isSelf: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  at: string;
  to: string | null;
}

export interface MeetingSession {
  active: boolean;
  meetingNumber: string | null;
  topic: string | null;
  role: MeetingRole | null;
  startedAt: string | null;
  selfId: string | null;
  audioMuted: boolean;
  videoOn: boolean;
  sharing: boolean;
  view: MeetingView;
  participants: Participant[];
  chat: ChatMessage[];
}

export interface JoinRequest {
  meetingNumber: string;
  password: string;
  displayName: string;
  role: MeetingRole;
  withAudio: boolean;
  withVideo: boolean;
}

export interface StartRequest {
  topic: string;
  displayName: string;
  withVideo: boolean;
}

export type MeetingControl =
  | { action: 'toggle-audio' }
  | { action: 'toggle-video' }
  | { action: 'toggle-share' }
  | { action: 'set-view'; view: MeetingView }
  | { action: 'mute-all' }
  | { action: 'mute-participant'; participantId: string }
  | { action: 'send-chat'; text: string }
  | { action: 'leave' };

export interface Bootstrap {
  settings: AppSettings;
  profile: Profile;
  meetings: MeetingRecord[];
  scheduled: ScheduledMeeting[];
  sdk: SdkState;
  capabilities: Capability[];
  app: { version: string; platform: string; isPackaged: boolean; electronVersion: string };
}

export interface BridgeResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

/** Auto-update status surfaced to the interface. */
export interface UpdateState {
  status: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'not-available' | 'error' | 'disabled';
  currentVersion: string;
  version?: string;
  percent?: number;
  message?: string;
}
