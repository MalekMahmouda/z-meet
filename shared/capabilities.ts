import type { Capability } from './types';

/**
 * Feature matrix for the Zoom Meeting SDK for Web (client view, 6.10.x).
 *
 * Source: developers.zoom.us/docs/meeting-sdk/web and the SDK's own type
 * definitions (ZoomMtg.init / join, inMeetingServiceListener). Z-Meet hosts the
 * SDK inside its own window: Zoom draws the meeting, Z-Meet keeps its frame,
 * history, contacts and settings around it.
 *
 * Two honest limits run through this list:
 *  - The Web SDK can join a meeting, but it cannot create one. That needs
 *    Zoom's REST API, so "start a meeting" stays unsupported here.
 *  - Controls inside Zoom's meeting view (audio, video, share, chat, host
 *    actions) are owned by the SDK, not by Z-Meet's own buttons.
 */
export const CAPABILITIES: Capability[] = [
  {
    id: 'join',
    label: 'Join a meeting',
    group: 'meeting',
    support: 'supported',
    note: 'Joined with a server-signed SDK JWT inside Zoom\'s own meeting view.',
  },
  {
    id: 'start',
    label: 'Start a meeting as host',
    group: 'meeting',
    support: 'unsupported',
    note: 'Creating a meeting needs Zoom\'s REST API. Schedule it in Zoom, then join it here as host.',
  },
  {
    id: 'audio',
    label: 'Microphone control',
    group: 'audio-video',
    support: 'supported',
    note: 'Zoom\'s meeting view owns the microphone, the device picker and mute.',
  },
  {
    id: 'video',
    label: 'Camera control',
    group: 'audio-video',
    support: 'supported',
    note: 'Camera on/off and device choice live in Zoom\'s meeting view.',
  },
  {
    id: 'share',
    label: 'Screen sharing',
    group: 'audio-video',
    support: 'supported',
    note: 'Screen share is started from Zoom\'s meeting view.',
  },
  {
    id: 'gallery',
    label: 'Gallery and speaker view',
    group: 'meeting',
    support: 'supported',
    note: 'Switched inside Zoom\'s view. Z-Meet cannot restyle Zoom\'s video tiles.',
  },
  {
    id: 'participants',
    label: 'Participants panel',
    group: 'collaboration',
    support: 'supported',
    note: 'Join and leave events feed Z-Meet\'s participant count, meeting history and contacts.',
  },
  {
    id: 'chat',
    label: 'In-meeting chat',
    group: 'collaboration',
    support: 'supported',
    note: 'In-meeting chat is used inside Zoom\'s meeting view.',
  },
  {
    id: 'host-controls',
    label: 'Host controls',
    group: 'host',
    support: 'partial',
    note: 'Mute-all, waiting room and co-host actions sit inside Zoom\'s view when he joins as host; Z-Meet\'s own buttons do not drive them.',
  },
  {
    id: 'recording',
    label: 'Recording',
    group: 'host',
    support: 'unsupported',
    note: 'The Web SDK cannot record locally. Cloud recording, if his Zoom account allows it, is started from Zoom itself.',
  },
  {
    id: 'reactions',
    label: 'Meeting reactions',
    group: 'collaboration',
    support: 'partial',
    note: 'Whatever his Zoom account exposes inside the meeting view. Z-Meet does not control reactions.',
  },
  {
    id: 'breakout',
    label: 'Breakout rooms',
    group: 'host',
    support: 'partial',
    note: 'Available inside Zoom\'s view when the account allows it and he is host. Z-Meet does not drive them.',
  },
  {
    id: 'polls',
    label: 'Polls and Q&A',
    group: 'collaboration',
    support: 'partial',
    note: 'Available inside Zoom\'s view when the account enables them. Z-Meet does not drive them.',
  },
  {
    id: 'contacts',
    label: 'Account contacts and cloud meetings',
    group: 'account',
    support: 'unsupported',
    note: 'Requires Zoom\'s REST API with OAuth. Z-Meet keeps its own local history and contacts instead.',
  },
  {
    id: 'schedule-cloud',
    label: 'Schedule meetings on your Zoom account',
    group: 'account',
    support: 'unsupported',
    note: 'Creating Zoom meetings needs the REST API. Z-Meet schedules locally and links each entry to its meeting ID.',
  },
];

export const CAPABILITY_MAP: Record<string, Capability> = Object.fromEntries(
  CAPABILITIES.map((capability) => [capability.id, capability]),
);

export function supportOf(id: string): Capability['support'] {
  return CAPABILITY_MAP[id]?.support ?? 'unsupported';
}
