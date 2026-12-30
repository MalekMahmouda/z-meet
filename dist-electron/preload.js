// electron/preload.ts
var import_electron = require("electron");

// shared/channels.ts
var CHANNELS = {
  bootstrap: "app:bootstrap",
  settingsUpdate: "settings:update",
  settingsReset: "settings:reset",
  profileUpdate: "profile:update",
  meetingAdd: "meetings:add",
  meetingUpdate: "meetings:update",
  scheduledAdd: "meetings:schedule",
  scheduledRemove: "meetings:cancel-scheduled",
  historyClear: "meetings:clear-history",
  sdkInspect: "sdk:inspect",
  sdkInitialize: "sdk:initialize",
  sdkJoin: "sdk:join",
  sdkStart: "sdk:start",
  sdkControl: "sdk:control",
  sdkVideoBounds: "sdk:video-bounds",
  windowMinimize: "window:minimize",
  windowToggleMaximize: "window:toggle-maximize",
  windowClose: "window:close",
  openExternal: "shell:open-external"
};
var EVENTS = {
  sdkState: "event:sdk-state",
  session: "event:session",
  windowState: "event:window-state"
};

// electron/preload.ts
var invoke = (channel, payload) => import_electron.ipcRenderer.invoke(channel, payload);
function subscribe(channel, listener) {
  const handler = (_event, payload) => listener(payload);
  import_electron.ipcRenderer.on(channel, handler);
  return () => import_electron.ipcRenderer.removeListener(channel, handler);
}
var api = {
  bootstrap: () => invoke(CHANNELS.bootstrap),
  updateSettings: (patch) => invoke(CHANNELS.settingsUpdate, patch),
  resetSettings: () => invoke(CHANNELS.settingsReset),
  updateProfile: (patch) => invoke(CHANNELS.profileUpdate, patch),
  addMeetingRecord: (record) => invoke(CHANNELS.meetingAdd, record),
  updateMeetingRecord: (id, patch) => invoke(CHANNELS.meetingUpdate, { id, patch }),
  scheduleMeeting: (entry) => invoke(CHANNELS.scheduledAdd, entry),
  cancelScheduledMeeting: (id) => invoke(CHANNELS.scheduledRemove, { id }),
  clearHistory: () => invoke(CHANNELS.historyClear),
  sdk: {
    inspect: () => invoke(CHANNELS.sdkInspect),
    initialize: () => invoke(CHANNELS.sdkInitialize),
    join: (request) => invoke(CHANNELS.sdkJoin, request),
    start: (request) => invoke(CHANNELS.sdkStart, request),
    control: (control) => invoke(CHANNELS.sdkControl, control),
    setVideoBounds: (bounds) => invoke(CHANNELS.sdkVideoBounds, bounds)
  },
  window: {
    minimize: () => invoke(CHANNELS.windowMinimize),
    toggleMaximize: () => invoke(CHANNELS.windowToggleMaximize),
    close: () => invoke(CHANNELS.windowClose)
  },
  system: {
    openExternal: (url) => invoke(CHANNELS.openExternal, { url }),
    applyTheme: (theme) => import_electron.ipcRenderer.send("app:apply-theme", theme),
    applyLoginItem: (enabled) => import_electron.ipcRenderer.send("app:apply-login-item", enabled)
  },
  on: {
    sdkState: (listener) => subscribe(EVENTS.sdkState, listener),
    session: (listener) => subscribe(EVENTS.session, listener),
    windowState: (listener) => subscribe(EVENTS.windowState, listener)
  },
  meta: {
    platform: process.platform,
    electron: process.versions.electron ?? ""
  }
};
import_electron.contextBridge.exposeInMainWorld("zmeet", api);
