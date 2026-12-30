import { Camera, Mic, MonitorPlay, Palette, ShieldCheck, SlidersHorizontal, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppSettings, ThemeMode, UpdateState } from '../../../shared/types';
import { Button } from '../components/ui/button';
import { Field, Select } from '../components/ui/input';
import { Panel, PanelBody, PanelHeader } from '../components/ui/panel';
import { Slider } from '../components/ui/slider';
import { Switch } from '../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { getBridge } from '../lib/bridge';
import { useApp } from '../state/AppState';
import { cn } from '../lib/cn';
import { useCameraPreview, useMediaDevices, useMicLevel } from '../lib/hooks';

export function SettingsScreen(): React.ReactElement {
  const { settings, updateSettings, clearHistory, meetings, notify, sdk, refreshSdk } = useApp();
  const { devices, refresh } = useMediaDevices();
  const [testCamera, setTestCamera] = useState(false);
  const [testMic, setTestMic] = useState(false);

  const cameras = devices.filter((device) => device.kind === 'videoinput');
  const microphones = devices.filter((device) => device.kind === 'audioinput');
  const speakers = devices.filter((device) => device.kind === 'audiooutput');

  const cameraId = settings.videoInputId ?? cameras[0]?.deviceId ?? null;
  const micId = settings.audioInputId ?? microphones[0]?.deviceId ?? null;
  const preview = useCameraPreview(cameraId, testCamera);
  const mic = useMicLevel(micId, testMic);

  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]): void => {
    void updateSettings({ [key]: value } as Partial<AppSettings>);
  };

  return (
    <div className="mx-auto w-full max-w-[1080px] px-7 py-6">
      <header className="mb-5">
        <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-fg">Settings</h1>
        <p className="mt-1 text-[12.5px] text-muted">Device preferences, appearance and privacy. Everything here is stored on this computer.</p>
      </header>

      <Tabs defaultValue="audio">
        <TabsList>
          <TabsTrigger value="audio">Audio</TabsTrigger>
          <TabsTrigger value="video">Video</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
          <TabsTrigger value="zoom">Zoom</TabsTrigger>
        <TabsTrigger value="application">Application</TabsTrigger>
        </TabsList>

        <TabsContent value="audio">
          <Panel>
            <PanelHeader title="Audio devices" icon={<Mic />} description="Z-Meet uses these defaults for the device check and passes them to Zoom when you join." />
            <PanelBody className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Microphone" htmlFor="audio-input">
                  <Select
                    id="audio-input"
                    value={micId ?? ''}
                    onChange={(event) => set('audioInputId', event.target.value || null)}
                  >
                    {microphones.length === 0 ? <option value="">No microphone detected</option> : null}
                    {microphones.map((device, index) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || `Microphone ${index + 1}`}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Speaker" htmlFor="audio-output" hint="Applied by the operating system's default output.">
                  <Select
                    id="audio-output"
                    value={settings.audioOutputId ?? speakers[0]?.deviceId ?? ''}
                    onChange={(event) => set('audioOutputId', event.target.value || null)}
                  >
                    {speakers.length === 0 ? <option value="">Default output</option> : null}
                    {speakers.map((device, index) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || `Speaker ${index + 1}`}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="rounded-[var(--radius-control)] border border-line bg-surface-2 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-medium text-fg-soft">Microphone test</p>
                  <Button size="sm" variant={testMic ? 'danger-ghost' : 'secondary'} onClick={() => setTestMic((current) => !current)}>
                    {testMic ? 'Stop test' : 'Start test'}
                  </Button>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-75" style={{ width: `${Math.min(100, Math.round(mic.level * 140))}%` }} />
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  {mic.error ?? (testMic ? 'Speak to check the level.' : 'The test listens locally and never records.')}
                </p>
              </div>

              <div className="space-y-1">
                <ToggleRow
                  label="Join meetings with microphone on"
                  description="Used as the default for the join form."
                  checked={settings.joinWithAudio}
                  onChange={(checked) => set('joinWithAudio', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 py-2">
                <span className="flex items-center gap-2 text-[11.5px] text-muted">
                  <Volume2 className="size-3.5" /> Device list
                </span>
                <Button size="sm" variant="ghost" onClick={() => void refresh()}>
                  Refresh devices
                </Button>
              </div>
            </PanelBody>
          </Panel>
        </TabsContent>

        <TabsContent value="video">
          <Panel>
            <PanelHeader title="Camera" icon={<Camera />} description="The preview uses the selected camera directly, so what you see is what Zoom receives." />
            <PanelBody className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_260px]">
                <div className="space-y-3">
                  <Field label="Camera" htmlFor="video-input">
                    <Select id="video-input" value={cameraId ?? ''} onChange={(event) => set('videoInputId', event.target.value || null)}>
                      {cameras.length === 0 ? <option value="">No camera detected</option> : null}
                      {cameras.map((device, index) => (
                        <option key={device.deviceId} value={device.deviceId}>
                          {device.label || `Camera ${index + 1}`}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <ToggleRow label="Mirror my preview" description="Only affects the preview, not what other participants see." checked={settings.mirrorPreview} onChange={(checked) => set('mirrorPreview', checked)} />
                  <ToggleRow label="Prefer HD video" description="Asks the camera for 720p in the device check." checked={settings.hdVideo} onChange={(checked) => set('hdVideo', checked)} />
                  <ToggleRow label="Join meetings with camera on" description="Used as the default for the join form." checked={settings.joinWithVideo} onChange={(checked) => set('joinWithVideo', checked)} />
                </div>
                <div className="relative aspect-video overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface-2">
                  <video
                    ref={preview.videoRef}
                    muted
                    playsInline
                    className={cn('size-full object-cover', settings.mirrorPreview && '-scale-x-100', !preview.ready && 'opacity-0')}
                  />
                  {!preview.ready ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
                      <Camera className="size-4 text-muted" />
                      <p className="text-[11px] leading-relaxed text-muted">{preview.error ?? 'Preview stopped'}</p>
                      <Button size="sm" variant="secondary" onClick={() => setTestCamera(true)}>
                        Start preview
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            </PanelBody>
          </Panel>
        </TabsContent>

        <TabsContent value="appearance">
          <Panel>
            <PanelHeader title="Appearance" icon={<Palette />} description="Z-Meet has a dark and a light theme built from the same design tokens." />
            <PanelBody className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {(['dark', 'light', 'system'] as ThemeMode[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => set('theme', option)}
                    className={cn(
                      'rounded-[var(--radius-control)] border p-3 text-left transition-colors',
                      settings.theme === option ? 'border-accent/50 bg-accent-soft' : 'border-line bg-surface-2 hover:border-line-strong',
                    )}
                  >
                    <div className={cn('mb-2 h-14 rounded-md border border-line', option === 'dark' ? 'bg-[#060908]' : option === 'light' ? 'bg-[#f4f7f6]' : 'bg-gradient-to-r from-[#060908] to-[#f4f7f6]')} />
                    <p className="text-[12px] font-medium capitalize text-fg">{option}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      {option === 'dark' ? 'Low light, high contrast' : option === 'light' ? 'Bright rooms and daylight' : 'Follows Windows'}
                    </p>
                  </button>
                ))}
              </div>
              <ToggleRow label="Reduce motion" description="Turns off transitions and animated accents across the app." checked={settings.reduceMotion} onChange={(checked) => set('reduceMotion', checked)} />
            </PanelBody>
          </Panel>
        </TabsContent>

        <TabsContent value="notifications">
          <Panel>
            <PanelHeader title="Notifications" icon={<MonitorPlay />} description="Z-Meet notifies you locally; nothing is sent to a server." />
            <PanelBody className="space-y-4">
              <ToggleRow
                label="Meeting reminders"
                description="A desktop notification before a scheduled meeting starts."
                checked={settings.notifications.meetingReminders}
                onChange={(checked) => set('notifications', { ...settings.notifications, meetingReminders: checked })}
              />
              <div className={cn('space-y-2 rounded-[var(--radius-control)] border border-line bg-surface-2 p-3', !settings.notifications.meetingReminders && 'opacity-50')}>
                <div className="flex items-center justify-between text-[12px] text-fg-soft">
                  <span>Remind me before</span>
                  <span className="font-medium text-fg">{settings.notifications.reminderMinutes} min</span>
                </div>
                <Slider
                  value={settings.notifications.reminderMinutes}
                  min={0}
                  max={30}
                  step={5}
                  disabled={!settings.notifications.meetingReminders}
                  onValueChange={(value) => set('notifications', { ...settings.notifications, reminderMinutes: value })}
                  aria-label="Reminder minutes"
                />
              </div>
              <ToggleRow
                label="Join and leave sounds"
                description="A short tone when you enter or leave a meeting."
                checked={settings.notifications.joinLeaveSounds}
                onChange={(checked) => set('notifications', { ...settings.notifications, joinLeaveSounds: checked })}
              />
              <ToggleRow
                label="Chat notifications"
                description="Show a notice when a meeting message arrives while the chat panel is closed."
                checked={settings.notifications.chatMessages}
                onChange={(checked) => set('notifications', { ...settings.notifications, chatMessages: checked })}
              />
            </PanelBody>
          </Panel>
        </TabsContent>

        <TabsContent value="privacy">
          <Panel>
            <PanelHeader title="Privacy" icon={<ShieldCheck />} description="Z-Meet keeps meeting data on this machine. There is no analytics service." />
            <PanelBody className="space-y-4">
              <ToggleRow
                label="Store meeting history"
                description="Record the meetings you join, their duration and participant count."
                checked={settings.privacy.storeMeetingHistory}
                onChange={(checked) => set('privacy', { ...settings.privacy, storeMeetingHistory: checked })}
              />
              <ToggleRow
                label="Clear history when Z-Meet quits"
                description="Remove the local meeting history on exit."
                checked={settings.privacy.clearHistoryOnQuit}
                onChange={(checked) => set('privacy', { ...settings.privacy, clearHistoryOnQuit: checked })}
              />
              <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 py-2.5">
                <div>
                  <p className="text-[12px] font-medium text-fg-soft">Local meeting history</p>
                  <p className="mt-0.5 text-[11px] text-muted">{meetings.length} record{meetings.length === 1 ? '' : 's'} stored</p>
                </div>
                <Button
                  size="sm"
                  variant="danger-ghost"
                  disabled={meetings.length === 0}
                  onClick={() => {
                    void clearHistory();
                    notify({ title: 'History cleared', tone: 'success' });
                  }}
                >
                  Clear now
                </Button>
              </div>
            </PanelBody>
          </Panel>
        </TabsContent>

        <TabsContent value="zoom">
          <Panel>
            <PanelHeader
              title="Zoom connection"
              icon={<ShieldCheck />}
              description="Z-Meet joins meetings with your own Zoom Meeting SDK app. The Client ID and Client Secret live in a .env file on this computer, never in the app bundle or the interface."
            />
            <PanelBody className="space-y-4">
              <div className="rounded-[var(--radius-control)] border border-line bg-surface-2 p-3">
                <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">Status</p>
                <p className="mt-1 flex items-center gap-2 text-[13px] font-medium text-fg">
                  <span className={cn('size-2 rounded-full', sdk.credentialsConfigured ? 'bg-accent' : 'bg-warn')} />
                  {sdk.credentialsConfigured ? 'Zoom credentials found' : 'No Zoom credentials yet'}
                </p>
                {sdk.message ? <p className="mt-1 text-[12px] text-muted">{sdk.message}</p> : null}
                {sdk.lastError ? <p className="mt-1 text-[12px] text-danger">{sdk.lastError}</p> : null}
              </div>
              <ol className="list-decimal space-y-1.5 pl-5 text-[12.5px] leading-relaxed text-muted">
                <li>In the Zoom App Marketplace, open your app, then Basic information.</li>
                <li>Copy the Client ID and the Client Secret.</li>
                <li>Press Open .env folder below, open the .env file and paste them as ZOOM_SDK_KEY and ZOOM_SDK_SECRET.</li>
                <li>Save the file, come back here and press Re-check.</li>
              </ol>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  onClick={async () => {
                    const bridge = await getBridge();
                    const result = await bridge.sdk.setupCredentials();
                    if (!result.ok) {
                      notify({ title: 'Could not open the folder', description: result.error, tone: 'error' });
                      return;
                    }
                    notify({
                      title: result.data?.created ? 'Credentials file created' : 'Credentials folder opened',
                      description: result.data?.created
                        ? 'Fill in ZOOM_SDK_KEY and ZOOM_SDK_SECRET, save, then press Re-check.'
                        : 'Edit .env in the folder that just opened, save, then press Re-check.',
                      tone: 'success',
                    });
                  }}
                >
                  Open .env folder
                </Button>
                <Button variant="secondary" onClick={() => void refreshSdk()}>
                  Re-check
                </Button>
              </div>
              <p className="text-[11.5px] leading-relaxed text-subtle">
                Nothing here is uploaded. Z-Meet signs each join locally and sends Zoom a short-lived token, never your secret.
              </p>
            </PanelBody>
          </Panel>
        </TabsContent>

        <TabsContent value="application">
          <Panel>
            <PanelHeader title="Application" icon={<SlidersHorizontal />} />
            <PanelBody className="space-y-4">
              <ToggleRow
                label="Launch Z-Meet when Windows starts"
                description="Keeps the client ready for morning meetings."
                checked={settings.application.launchAtLogin}
                onChange={(checked) => set('application', { ...settings.application, launchAtLogin: checked })}
              />
              <ToggleRow
                label="Confirm before leaving a meeting"
                description="Ask before you leave a call by accident."
                checked={settings.application.confirmLeave}
                onChange={(checked) => set('application', { ...settings.application, confirmLeave: checked })}
              />
              <UpdatesPanel />
              <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 py-2.5">
                <div>
                  <p className="text-[12px] font-medium text-fg-soft">Reset settings</p>
                  <p className="mt-0.5 text-[11px] text-muted">Restores every preference to its default. Meeting history is kept.</p>
                </div>
                <ResetButton />
              </div>
            </PanelBody>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function UpdatesPanel(): React.ReactElement {
  const [state, setState] = useState<UpdateState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    void (async () => {
      const bridge = await getBridge();
      const result = await bridge.updates.check();
      if (result.ok && result.data) setState(result.data);
      unsubscribe = bridge.on.updateState(setState);
    })();
    return () => unsubscribe?.();
  }, []);

  const check = async (): Promise<void> => {
    setBusy(true);
    const bridge = await getBridge();
    const result = await bridge.updates.check();
    setBusy(false);
    if (result.ok && result.data) setState(result.data);
  };

  const install = async (): Promise<void> => {
    const bridge = await getBridge();
    await bridge.updates.install();
  };

  const label = (() => {
    if (!state) return 'Checking for updates…';
    switch (state.status) {
      case 'disabled':
        return state.message ?? 'Updates are checked in the installed app.';
      case 'checking':
        return 'Checking the release feed…';
      case 'available':
        return `Version ${state.version} is available and downloading.`;
      case 'downloading':
        return `Downloading ${state.version ?? 'the update'}… ${state.percent ?? 0}%`;
      case 'downloaded':
        return `Version ${state.version} is ready. Restart Z-Meet to install it.`;
      case 'not-available':
        return `Z-Meet ${state.currentVersion} is the newest version.`;
      case 'error':
        return state.message ?? 'The update check failed.';
      default:
        return `Z-Meet ${state.currentVersion}.`;
    }
  })();

  return (
    <div className="rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-fg-soft">Updates</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{label}</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-subtle">
            Updates come from the project's GitHub releases and are checked against the published checksum before they install.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {state?.status === 'downloaded' ? (
            <Button size="sm" variant="primary" onClick={() => void install()}>
              Restart and install
            </Button>
          ) : null}
          <Button size="sm" variant="secondary" onClick={() => void check()} disabled={busy || state?.status === 'checking'}>
            {busy ? 'Checking…' : 'Check now'}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ResetButton(): React.ReactElement {
  const { bridge, notify } = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={busy}
      onClick={async () => {
        if (!bridge) return;
        setBusy(true);
        const result = await bridge.resetSettings();
        setBusy(false);
        if (result.ok) {
          notify({ title: 'Settings reset', description: 'Restart Z-Meet to apply every default.', tone: 'success' });
        } else {
          notify({ title: 'Reset failed', description: result.error, tone: 'error' });
        }
      }}
    >
      {busy ? 'Resetting…' : 'Reset'}
    </Button>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}): React.ReactElement {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[var(--radius-control)] border border-line bg-surface-2/60 px-3 py-2.5">
      <div>
        <p className="text-[12px] font-medium text-fg-soft">{label}</p>
        <p className="mt-0.5 max-w-md text-[11px] leading-relaxed text-muted">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
    }
