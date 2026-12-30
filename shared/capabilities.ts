import type { Capability } from './types';

/**
 * Feature matrix for the Zoom Meeting SDK Electron wrapper.
 *
 * Source: Zoom's Meeting SDK Electron documentation and the wrapper module map
 * (developers.zoom.us/docs/meeting-sdk/electron, module reference for
 * zoom_meeting, zoom_meeting_audio, zoom_meeting_video, zoom_meeting_share,
 * zoom_meeting_participants_ctrl, zoom_meeting_chat, zoom_meeting_recording,
 * zoom_setting_*, zoom_rawdata, zoom_meeting_polling, zoom_meeting_qa,
 * zoom_meeting_whiteboard). Zoom labels the wrapper "limited support" and
 * recommends the native Windows/macOS SDKs for most integrations.
 *
 * Entries are deliberately conservative: anything the wrapper does not expose a
 * documented module for is marked unsupported rather than guessed, and the UI
 * disables those controls instead of pretending they work.
 */
export const CAPABILITIES: Capability[] = [
  {
    id: 'join',
    label: 'Join a meeting',
    group: 'meeting',
    support: 'supported',
    note: 'zoom_meeting join with a server-signed SDK JWT.',
  },
  {
    id: 'start',
    label: 'Start a meeting as host',
    group: 'meeting',
    support: 'supported',
    note: 'zoom_meeting start. Requires a host account (ZAK) for meetings you own.',
  },
  {
    id: 'audio',
    label: 'Microphone control',
    group: 'audio-video',
    support: 'supported',
    note: 'zoom_meeting_audio mute/unmute and device selection.',
  },
  {
    id: 'video',
    label: 'Camera control',
    group: 'audio-video',
    support: 'supported',
    note: 'zoom_meeting_video start/stop and device selection.',
  },
  {
    id: 'share',
    label: 'Screen sharing',
    group: 'audio-video',
    support: 'supported',
    note: 'zoom_meeting_share start/stop share.',
  },
  {
    id: 'gallery',
    label: 'Gallery and speaker view',
    group: 'meeting',
    support: 'partial',
    note: 'The wrapper renders Zoom video into a native window. Z-Meet can switch Zoom between gallery and speaker layout; it cannot restyle Zoom video tiles itself.',
  },
  {
    id: 'participants',
    label: 'Participants panel',
    group: 'collaboration',
    support: 'supported',
    note: 'zoom_meeting_participants_ctrl participant list and change events.',
  },
  {
    id: 'chat',
    label: 'In-meeting chat',
    group: 'collaboration',
    support: 'supported',
    note: 'zoom_meeting_chat send/receive for in-meeting chat.',
  },
  {
    id: 'host-controls',
    label: 'Host controls (mute all)',
    group: 'host',
    support: 'partial',
    note: 'Participants controller exposes mute-all and per-participant mute. Waiting room, co-host assignment and recording prompts are not exposed by the wrapper.',
  },
  {
    id: 'recording',
    label: 'Local recording',
    group: 'host',
    support: 'partial',
    note: 'zoom_meeting_recording can start/stop local recording, but the wrapper has no consent UI. Z-Meet asks the host to confirm before starting.',
  },
  {
    id: 'reactions',
    label: 'Meeting reactions',
    group: 'collaboration',
    support: 'unsupported',
    note: 'The Electron wrapper publishes no reactions module. Z-Meet hides reactions instead of faking them.',
  },
  {
    id: 'breakout',
    label: 'Breakout rooms',
    group: 'host',
    support: 'partial',
    note: 'The wrapper exposes breakout-room callbacks, but no stable create/assign API in the documented surface, so Z-Meet does not surface them.',
  },
  {
    id: 'polls',
    label: 'Polls and Q&A',
    group: 'collaboration',
    support: 'unsupported',
    note: 'Polling and Q&A modules exist in the native SDK, but are not part of the documented Electron wrapper surface Z-Meet targets.',
  },
  {
    id: 'contacts',
    label: 'Account contacts and cloud meetings',
    group: 'account',
    support: 'unsupported',
    note: 'Requires Zoom REST API + OAuth, which the Meeting SDK does not provide. Z-Meet keeps its own local meeting history instead.',
  },
  {
    id: 'schedule-cloud',
    label: 'Schedule meetings on your Zoom account',
    group: 'account',
    support: 'unsupported',
    note: 'Creating Zoom meetings needs the REST API with OAuth. Z-Meet schedules locally and links each entry to its meeting ID.',
  },
];

export const CAPABILITY_MAP: Record<string, Capability> = Object.fromEntries(
  CAPABILITIES.map((capability) => [capability.id, capability]),
);

export function supportOf(id: string): Capability['support'] {
  return CAPABILITY_MAP[id]?.support ?? 'unsupported';
}
