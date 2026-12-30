import { contextBridge, ipcRenderer } from 'electron';

/**
 * Bridge for the meeting page only: it can ask for its signed join payload and
 * report lifecycle events. It never sees the SDK secret.
 */
contextBridge.exposeInMainWorld('zmeetMeeting', {
  config: () => ipcRenderer.invoke('meeting:config'),
  report: (payload: unknown) => ipcRenderer.send('meeting:event', payload),
  onCommand: (listener: (command: { type: string; value?: unknown }) => void) => {
    ipcRenderer.on('meeting:command', (_event, command: { type: string; value?: unknown }) => listener(command));
  },
});
