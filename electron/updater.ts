import { app } from 'electron';
import { autoUpdater } from 'electron-updater';
import type { UpdateState } from '../shared/types';

/**
 * Auto-update through electron-builder's updater.
 *
 * The update feed is the GitHub release this app is published to, declared in
 * electron-builder.yml, so the packaged app carries app-update.yml with the
 * repository it belongs to. electron-updater verifies the sha512 recorded in
 * the release's latest.yml before it installs anything, and only runs in a
 * packaged build: a development run reports that honestly instead of pretending
 * to check.
 */
export class Updater {
  private state: UpdateState = { status: 'idle', currentVersion: app.getVersion() };

  constructor(private readonly onChange: (state: UpdateState) => void) {}

  init(): void {
    this.publish();
    if (!app.isPackaged) {
      this.set({ status: 'disabled', message: 'Updates are checked in the installed app.' });
      return;
    }
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('checking-for-update', () => this.set({ status: 'checking' }));
    autoUpdater.on('update-available', (info) => this.set({ status: 'available', version: info.version }));
    autoUpdater.on('update-not-available', () => this.set({ status: 'not-available' }));
    autoUpdater.on('download-progress', (progress) =>
      this.set({ status: 'downloading', percent: Math.round(progress.percent) }),
    );
    autoUpdater.on('update-downloaded', (info) => this.set({ status: 'downloaded', version: info.version }));
    autoUpdater.on('error', (error) =>
      this.set({ status: 'error', message: error?.message ?? 'The update check failed.' }),
    );

    // A quiet check shortly after launch, then the interface can ask again.
    setTimeout(() => void this.check(), 8000);
  }

  async check(): Promise<UpdateState> {
    if (!app.isPackaged) return this.snapshot();
    try {
      await autoUpdater.checkForUpdates();
    } catch (error) {
      this.set({ status: 'error', message: error instanceof Error ? error.message : 'The update check failed.' });
    }
    return this.snapshot();
  }

  install(): void {
    if (!app.isPackaged) return;
    autoUpdater.quitAndInstall();
  }

  snapshot(): UpdateState {
    return { ...this.state };
  }

  private set(patch: Partial<UpdateState>): void {
    this.state = { ...this.state, ...patch, currentVersion: app.getVersion() };
    this.publish();
  }

  private publish(): void {
    this.onChange(this.snapshot());
  }
}
