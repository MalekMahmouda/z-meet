import { EventEmitter } from 'node:events';
import type {
  ChatMessage,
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
import { loadZoomSdk, type LoadedSdk, type ZoomSdkModule } from './sdkLoader';

/**
 * Thin, defensive adapter over the Zoom Meeting SDK Electron wrapper.
 *
 * Why defensive: Zoom ships the wrapper as a versioned native addon whose
 * controller accessors have changed between releases. Every call below is
 * resolved against a short list of documented accessor paths and reports the
 * exact failure instead of throwing into the void, so a version mismatch shows
 * up in the UI as "this SDK build does not expose X" rather than a dead button.
 */
export interface ZoomManagerOptions {
  resourcesPath: string;
  userDataPath: string;
  appPath: string;
  onState: (state: SdkState) => void;
  onSession: (session: MeetingSession) => void;
}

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

export class ZoomManager extends EventEmitter {
  private sdk: LoadedSdk | null = null;
  private credentials: ZoomCredentials | null = null;
  private credentialsReason: string | null = null;
  private state: SdkState;
  private session: MeetingSession = { ...EMPTY_SESSION };
  private initialized = false;
  private authenticated = false;
  private eventsBound = false;

  constructor(private readonly options: ZoomManagerOptions) {
    super();
    const { credentials, report } = loadCredentials([options.userDataPath, options.appPath]);
    this.credentials = credentials;
    this.credentialsReason = report.reason;
    this.state = {
      status: 'idle',
      sdkVersion: null,
      sdkSource: null,
      message: 'Checking the Zoom SDK installation.',
      detail: null,
      credentialsConfigured: report.configured,
      lastError: null,
    };
  }

  describe(): SdkState {
    return { ...this.state };
  }

  sessionSnapshot(): MeetingSession {
    return { ...this.session, participants: [...this.session.participants], chat: [...this.session.chat] };
  }

  /** Inspects the installation without touching Zoom's servers. */
  inspect(): SdkState {
    if (!this.credentials) {
      this.setState({
        status: 'unconfigured',
        message: 'Zoom SDK credentials are missing.',
        detail: this.credentialsReason,
      });
      return this.describe();
    }

    const result = loadZoomSdk({
      resourcesPath: this.options.resourcesPath,
      userDataPath: this.options.userDataPath,
      appPath: this.options.appPath,
    });

    if (!result.ok) {
      this.setState({
        status: 'unavailable',
        message: result.reason,
        detail: result.tried.join('\n'),
        sdkVersion: null,
        sdkSource: null,
      });
      return this.describe();
    }

    this.sdk = result.sdk;
    this.setState({
      status: 'idle',
      message: `Zoom Meeting SDK ${result.sdk.version ?? ''} loaded from ${result.sdk.source}.`.replace('  ', ' '),
      detail: null,
      sdkVersion: result.sdk.version,
      sdkSource: result.sdk.source,
    });
    return this.describe();
  }

  /** Initializes the wrapper and authorizes with a short-lived SDK JWT. */
  async initialize(): Promise<SdkState> {
    if (this.initialized && this.authenticated) return this.describe();
    if (this.state.status === 'unavailable' || this.state.status === 'unconfigured') return this.describe();

    const sdk = this.sdk ?? (this.inspect().status === 'idle' ? this.sdk : null);
    if (!sdk) return this.describe();
    if (!this.credentials) return this.describe();

    this.setState({ status: 'initializing', message: 'Starting the Zoom Meeting SDK.', lastError: null });
    try {
      await sdk.module.init?.({ domain: 'zoom.us', enableLog: process.env.ZOOM_SDK_VERBOSE === '1' });
      this.initialized = true;
      this.bindEvents(sdk.module);

      this.setState({ status: 'authorizing', message: 'Authorizing with Zoom.' });
      const { signature } = generateSignature({
        sdkKey: this.credentials.sdkKey,
        sdkSecret: this.credentials.sdkSecret,
        meetingNumber: '0000000000',
        role: 0,
        ttlSeconds: this.credentials.ttlSeconds,
      });
      await sdk.module.auth?.({ jwtToken: signature });
      this.authenticated = true;
      this.setState({ status: 'ready', message: 'Zoom SDK ready.' });
    } catch (error) {
      this.fail('Could not initialize the Zoom SDK.', error);
    }
    return this.describe();
  }

  async join(request: JoinRequest): Promise<SdkState> {
    const ready = await this.initialize();
    if (ready.status !== 'ready' || !this.sdk || !this.credentials) return ready;

    this.setState({ status: 'joining', message: `Joining meeting ${request.meetingNumber}.`, lastError: null });
    try {
      const { signature } = generateSignature({
        sdkKey: this.credentials.sdkKey,
        sdkSecret: this.credentials.sdkSecret,
        meetingNumber: request.meetingNumber,
        role: request.role === 'host' ? 1 : 0,
        ttlSeconds: this.credentials.ttlSeconds,
      });

      await this.sdk.module.join?.({
        meetingNumber: request.meetingNumber,
        userName: request.displayName,
        password: request.password,
        customerKey: '',
        zak: process.env.ZOOM_ZAK ?? '',
        signature,
      });

      this.startSession(request.meetingNumber, null, request.role, !request.withAudio, request.withVideo);
      this.setState({ status: 'in-meeting', message: 'In meeting.' });
      await this.refreshParticipants();
    } catch (error) {
      this.fail('Zoom rejected the join request.', error);
    }
    return this.describe();
  }

  /**
   * Starting a meeting needs a Zoom Access Key (ZAK) for the host account.
   * Without one Zoom joins the same meeting as a participant, so the manager
   * reports that instead of claiming a host session.
   */
  async start(request: StartRequest): Promise<SdkState> {
    const zak = (process.env.ZOOM_ZAK ?? '').trim();
    if (!zak) {
      this.setState({
        status: this.state.status === 'in-meeting' ? 'in-meeting' : 'error',
        lastError:
          'Starting your own meeting needs a Zoom Access Key (ZAK) for your account. Add ZOOM_ZAK to the app .env, or join with a meeting ID instead.',
        message: 'Host start is not configured.',
      });
      return this.describe();
    }
    const number = (process.env.ZOOM_PERSONAL_MEETING_ID ?? '').trim();
    if (!number) {
      this.setState({
        status: 'error',
        lastError: 'Set ZOOM_PERSONAL_MEETING_ID to the meeting ID Z-Meet should start.',
        message: 'Host start is not configured.',
      });
      return this.describe();
    }
    return this.join({
      meetingNumber: number,
      password: '',
      displayName: request.displayName,
      role: 'host',
      withAudio: true,
      withVideo: request.withVideo,
    });
  }

  async control(control: MeetingControl): Promise<{ ok: boolean; error?: string }> {
    if (!this.sdk) return { ok: false, error: 'The Zoom SDK is not loaded.' };

    try {
      switch (control.action) {
        case 'toggle-audio': {
          const muted = !this.session.audioMuted;
          const controller = this.controller(['meetingService', 'getMeetingAudioController'], ['getMeetingAudioController']);
          await this.invokeOn(controller, muted ? ['muteAudio'] : ['unmuteAudio'], muted);
          this.patchSession({ audioMuted: muted });
          this.patchSelf({ audio: muted ? 'muted' : 'on' });
          return { ok: true };
        }
        case 'toggle-video': {
          const next = !this.session.videoOn;
          const controller = this.controller(['meetingService', 'getMeetingVideoController'], ['getMeetingVideoController']);
          await this.invokeOn(controller, next ? ['startVideo'] : ['stopVideo']);
          this.patchSession({ videoOn: next });
          this.patchSelf({ video: next });
          return { ok: true };
        }
        case 'toggle-share': {
          const next = !this.session.sharing;
          const controller = this.controller(['meetingService', 'getMeetingShareController'], ['getMeetingShareController']);
          await this.invokeOn(controller, next ? ['startShareScreen'] : ['stopShare']);
          this.patchSession({ sharing: next });
          return { ok: true };
        }
        case 'set-view': {
          this.patchSession({ view: control.view });
          return { ok: true };
        }
        case 'mute-all': {
          const controller = this.controller(
            ['meetingService', 'getMeetingParticipantsController'],
            ['getMeetingParticipantsController'],
          );
          await this.invokeOn(controller, ['muteAll']);
          this.patchSession({
            participants: this.session.participants.map((participant) =>
              participant.isSelf ? participant : { ...participant, audio: 'muted' },
            ),
          });
          return { ok: true };
        }
        case 'mute-participant': {
          const controller = this.controller(
            ['meetingService', 'getMeetingParticipantsController'],
            ['getMeetingParticipantsController'],
          );
          await this.invokeOn(controller, ['muteAudio', 'muteUserAudio'], Number.parseInt(control.participantId, 10));
          return { ok: true };
        }
        case 'send-chat': {
          const text = control.text.trim();
          if (!text) return { ok: false, error: 'Nothing to send.' };
          const controller = this.controller(['meetingService', 'getMeetingChatController'], ['getMeetingChatController']);
          await this.invokeOn(controller, ['sendChatToAll'], text);
          const message: ChatMessage = {
            id: `local-${Date.now()}`,
            senderId: this.session.selfId ?? 'self',
            senderName: 'You',
            text,
            at: new Date().toISOString(),
            to: null,
          };
          this.patchSession({ chat: [...this.session.chat, message] });
          return { ok: true };
        }
        case 'leave': {
          await this.leave();
          return { ok: true };
        }
        default:
          return { ok: false, error: 'Unknown control.' };
      }
    } catch (error) {
      const message = (error as Error).message || 'The Zoom SDK rejected that action.';
      this.setState({ lastError: message });
      return { ok: false, error: message };
    }
  }

  async leave(): Promise<void> {
    try {
      const meetingService = this.resolve(['meetingService']);
      await this.invokeOn(meetingService, ['leaveMeeting'], undefined);
    } catch (error) {
      console.error('[zoom] leave failed:', error);
    }
    this.session = { ...EMPTY_SESSION };
    this.options.onSession(this.sessionSnapshot());
    this.setState({
      status: this.sdk ? 'ready' : this.state.status,
      message: this.sdk ? 'Left the meeting.' : this.state.message,
    });
  }

  /** Positions the SDK's native video window over the app's stage area. */
  setVideoBounds(bounds: { x: number; y: number; width: number; height: number } | null): void {
    if (!this.sdk) return;
    try {
      const video = this.resolve(['meetingService']);
      const method = video?.setVideoWindowBounds ?? video?.setVideoContainer;
      if (typeof method === 'function') {
        (method as (...args: unknown[]) => void).call(video, bounds);
      }
    } catch (error) {
      console.error('[zoom] could not position the video window:', error);
    }
  }

  private bindEvents(sdk: ZoomSdkModule): void {
    if (this.eventsBound || typeof sdk.on !== 'function') return;
    this.eventsBound = true;
    const safeOn = (event: string, handler: (...args: unknown[]) => void): void => {
      try {
        sdk.on?.(event, handler);
      } catch (error) {
        console.error(`[zoom] could not subscribe to ${event}:`, error);
      }
    };

    safeOn('user-join', () => void this.refreshParticipants());
    safeOn('user-left', () => void this.refreshParticipants());
    safeOn('meeting-ended', () => {
      this.session = { ...EMPTY_SESSION };
      this.options.onSession(this.sessionSnapshot());
      this.setState({ status: 'ready', message: 'The meeting ended.' });
    });
    safeOn('chat-message', (...args) => {
      const payload = args[0] as { senderName?: string; content?: string; message?: string; senderId?: number } | undefined;
      const text = payload?.content ?? payload?.message ?? '';
      if (!text) return;
      const message: ChatMessage = {
        id: `sdk-${Date.now()}`,
        senderId: String(payload?.senderId ?? 'participant'),
        senderName: payload?.senderName ?? 'Participant',
        text,
        at: new Date().toISOString(),
        to: null,
      };
      this.patchSession({ chat: [...this.session.chat, message] });
    });
  }

  private async refreshParticipants(): Promise<void> {
    try {
      const controller = this.controller(
        ['meetingService', 'getMeetingParticipantsController'],
        ['getMeetingParticipantsController'],
      );
      const list = await this.invokeOn(controller, ['getParticipantsList']);
      const participants = normalizeParticipants(list);
      if (participants.length) this.patchSession({ participants });
    } catch (error) {
      console.error('[zoom] could not read the participant list:', error);
    }
  }

  private controller(paths: string[], accessors: string[]): Record<string, unknown> | null {
    const service = this.resolve(paths);
    if (!service) return null;
    for (const accessor of accessors) {
      const candidate = service[accessor];
      if (typeof candidate === 'function') {
        return (candidate as () => Record<string, unknown>).call(service);
      }
      if (candidate && typeof candidate === 'object') return candidate as Record<string, unknown>;
    }
    return null;
  }

  private resolve(path: string[]): Record<string, unknown> | null {
    let cursor: unknown = this.sdk?.module;
    for (const segment of path) {
      if (!cursor || typeof cursor !== 'object') return null;
      const value = (cursor as Record<string, unknown>)[segment];
      cursor = typeof value === 'function' ? (value as () => unknown).call(cursor) : value;
    }
    return cursor && typeof cursor === 'object' ? (cursor as Record<string, unknown>) : null;
  }

  private async invokeOn(target: Record<string, unknown> | null, methods: string[], ...args: unknown[]): Promise<unknown> {
    if (!target) throw new Error('This Zoom SDK build does not expose the controller for that action.');
    for (const name of methods) {
      const fn = target[name];
      if (typeof fn === 'function') {
        return await (fn as (...callArgs: unknown[]) => unknown).call(target, ...args);
      }
    }
    throw new Error(`This Zoom SDK build does not expose ${methods.join(' or ')}.`);
  }

  private startSession(meetingNumber: string, topic: string | null, role: MeetingRole, audioMuted: boolean, videoOn: boolean): void {
    this.session = {
      active: true,
      meetingNumber,
      topic,
      role,
      startedAt: new Date().toISOString(),
      selfId: '1',
      audioMuted,
      videoOn,
      sharing: false,
      view: 'gallery',
      participants: [],
      chat: [],
    };
    this.options.onSession(this.sessionSnapshot());
  }

  private patchSession(patch: Partial<MeetingSession>): void {
    this.session = { ...this.session, ...patch };
    this.options.onSession(this.sessionSnapshot());
  }

  private patchSelf(patch: Partial<Participant>): void {
    this.patchSession({
      participants: this.session.participants.map((participant) =>
        participant.isSelf ? { ...participant, ...patch } : participant,
      ),
    });
  }

  private fail(message: string, error: unknown): void {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`[zoom] ${message}`, error);
    this.setState({ status: 'error', message, lastError: detail });
  }

  private setState(patch: Partial<SdkState>): void {
    this.state = { ...this.state, ...patch };
    this.options.onState(this.describe());
  }
}

function normalizeParticipants(list: unknown): Participant[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((raw, index) => {
      const entry = raw as Record<string, unknown>;
      const id = String(entry.userId ?? entry.id ?? index + 1);
      return {
        id,
        displayName: String(entry.userName ?? entry.displayName ?? `Participant ${index + 1}`),
        role: entry.isHost ? 'host' : entry.isCoHost ? 'cohost' : 'participant',
        audio: entry.isAudioMuted === true ? 'muted' : entry.isAudioMuted === false ? 'on' : 'unknown',
        video: entry.isVideoOn === true,
        speaking: entry.isSpeaking === true,
        isSelf: entry.isSelf === true,
      } satisfies Participant;
    })
    .filter((participant) => participant.displayName.length > 0);
}
