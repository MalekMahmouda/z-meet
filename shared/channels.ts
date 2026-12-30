/** IPC channel names, shared so main and preload cannot drift apart. */
export const CHANNELS = {
  bootstrap: 'app:bootstrap',
  settingsUpdate: 'settings:update',
  settingsReset: 'settings:reset',
  profileUpdate: 'profile:update',
  meetingAdd: 'meetings:add',
  meetingUpdate: 'meetings:update',
  scheduledAdd: 'meetings:schedule',
  scheduledRemove: 'meetings:cancel-scheduled',
  historyClear: 'meetings:clear-history',
  sdkInspect: 'sdk:inspect',
  credentialsSetup: 'credentials:setup',
  sdkInitialize: 'sdk:initialize',
  sdkJoin: 'sdk:join',
  sdkStart: 'sdk:start',
  sdkControl: 'sdk:control',
  sdkVideoBounds: 'sdk:video-bounds',
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggle-maximize',
  windowClose: 'window:close',
  openExternal: 'shell:open-external',
  updateCheck: 'update:check',
  updateInstall: 'update:install',
} as const;

export const EVENTS = {
  sdkState: 'event:sdk-state',
  session: 'event:session',
  windowState: 'event:window-state',
  updateState: 'event:update-state',
} as const;
