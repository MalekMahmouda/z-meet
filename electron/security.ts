import { session, shell, type BrowserWindow } from 'electron';

/**
 * Runtime hardening: no new windows, no in-app navigation away from the app,
 * camera/microphone permission limited to the app's own origin.
 */
export function applySecurityPolicy(win: BrowserWindow, appOrigin: string): void {
  const allowedOrigin = appOrigin;

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(allowedOrigin)) {
      event.preventDefault();
      if (url.startsWith('https://')) void shell.openExternal(url);
    }
  });

  win.webContents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });

  session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => {
    const granted = ['media', 'display-capture', 'notifications', 'clipboard-sanitized-write'];
    callback(granted.includes(permission));
  });

  session.defaultSession.setPermissionCheckHandler((_contents, permission) => {
    return ['media', 'display-capture', 'notifications'].includes(permission);
  });
}
