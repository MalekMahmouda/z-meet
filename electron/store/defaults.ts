import type { AppSettings, Profile } from '../../shared/types';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  audioInputId: null,
  audioOutputId: null,
  videoInputId: null,
  mirrorPreview: true,
  joinWithAudio: true,
  joinWithVideo: true,
  hdVideo: true,
  notifications: {
    meetingReminders: true,
    reminderMinutes: 10,
    joinLeaveSounds: true,
    chatMessages: true,
  },
  privacy: {
    storeMeetingHistory: true,
    clearHistoryOnQuit: false,
  },
  application: {
    launchAtLogin: false,
    confirmLeave: true,
  },
  reduceMotion: false,
};

export const DEFAULT_PROFILE: Profile = {
  displayName: 'Malek Mahmoud',
  email: '',
  role: 'Host',
  timezone: 'Asia/Riyadh',
  avatarDataUrl: null,
  personalMeetingNumber: '',
  personalLink: '',
};
