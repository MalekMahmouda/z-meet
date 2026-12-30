import { AlertTriangle, CalendarDays, Clock3, Loader2, LogIn, Mic, Trash2, Video, VideoOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatMeetingNumber, normalizeDisplayName, normalizeMeetingNumber } from '../../../shared/validation';
import type { MeetingRole } from '../../../shared/types';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { EmptyState } from '../components/ui/empty-state';
import { Field, Input, Select } from '../components/ui/input';
import { Panel, PanelBody, PanelHeader } from '../components/ui/panel';
import { Switch } from '../components/ui/switch';
import { useApp } from '../state/AppState';
import { cn } from '../lib/cn';
import { formatDateTime, formatDuration } from '../lib/format';
import { useCameraPreview, useMediaDevices, useMicLevel } from '../lib/hooks';

export function MeetingsScreen({ onJoined }: { onJoined: () => void }): React.ReactElement {
  const { profile, settings, sdk, meetings, scheduled, joinMeeting, cancelScheduledMeeting, clearHistory, notify } = useApp();
  const { devices } = useMediaDevices();
  const [meetingNumber, setMeetingNumber] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [role, setRole] = useState<MeetingRole>('participant');
  const [withAudio, setWithAudio] = useState(settings.joinWithAudio);
  const [withVideo, setWithVideo] = useState(settings.joinWithVideo);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [previewOn, setPreviewOn] = useState(true);

  const videoDevice = settings.videoInputId ?? devices.find((device) => device.kind === 'videoinput')?.deviceId ?? null;
  const audioDevice = settings.audioInputId ?? devices.find((device) => device.kind === 'audioinput')?.deviceId ?? null;
  const preview = useCameraPreview(videoDevice, previewOn && withVideo);
  const mic = useMicLevel(audioDevice, previewOn && withAudio);

  useEffect(() => {
    setDisplayName((current) => current || profile.displayName);
  }, [profile.displayName]);

  const sdkReady = sdk.status === 'ready' || sdk.status === 'in-meeting';
  const sdkReason =
    sdk.status === 'unavailable'
      ? 'The Zoom Meeting SDK is not installed on this computer, so Z-Meet cannot join a live meeting yet.'
      : sdk.status === 'unconfigured'
        ? 'Zoom SDK credentials are missing, so Z-Meet cannot sign a meeting request.'
        : sdk.status === 'error'
          ? sdk.lastError ?? 'The Zoom SDK reported an error.'
          : sdk.message ?? 'The Zoom SDK is not ready.';

  const history = useMemo(() => meetings.slice(0, 12), [meetings]);

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    const idCheck = normalizeMeetingNumber(meetingNumber);
    if (!idCheck.valid) {
      setError(idCheck.error);
      return;
    }
    const nameCheck = normalizeDisplayName(displayName);
    if (!nameCheck.valid) {
      setError(nameCheck.error);
      return;
    }
    setError(null);
    setJoining(true);
    const result = await joinMeeting({
      meetingNumber: idCheck.value,
      password: password.trim(),
      displayName: nameCheck.value,
      role,
      withAudio,
      withVideo,
    });
    setJoining(false);
    if (result.ok) {
      onJoined();
      return;
    }
    setError(result.error ?? 'Zoom did not join the meeting.');
    notify({ title: 'Join failed', description: result.error, tone: 'error' });
  };

  return (
    <div className="mx-auto w-full max-w-[1180px] px-7 py-6">
      <header className="mb-5">
        <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-fg">Meetings</h1>
        <p className="mt-1 text-[12.5px] text-muted">Join with a meeting ID, check your devices, and review what you have attended.</p>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel>
          <PanelHeader title="Join a meeting" icon={<LogIn />} description="Use the ID and passcode from your Zoom invitation." />
          <PanelBody>
            {!sdkReady ? (
              <div className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-control)] border border-warning/30 bg-warning/10 p-3 text-[11.5px] leading-relaxed">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
                <div>
                  <p className="font-medium text-fg">Zoom SDK not ready</p>
                  <p className="mt-0.5 text-muted">{sdkReason}</p>
                </div>
              </div>
            ) : null}

            <form onSubmit={(event) => void submit(event)} className="space-y-3">
              <div className="grid grid-cols-[1.3fr_0.7fr] gap-3">
                <Field label="Meeting ID" htmlFor="join-id" error={error && !meetingNumber ? error : null}>
                  <Input
                    id="join-id"
                    value={meetingNumber}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, '').slice(0, 11);
                      setMeetingNumber(digits);
                      setError(null);
                    }}
                    placeholder="842 736 2917"
                    inputMode="numeric"
                    autoComplete="off"
                    autoFocus
                  />
                </Field>
                <Field label="Passcode" htmlFor="join-pass" hint="If required">
                  <Input
                    id="join-pass"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    maxLength={32}
                    autoComplete="off"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-[1.3fr_0.7fr] gap-3">
                <Field label="Display name" htmlFor="join-name">
                  <Input
                    id="join-name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    maxLength={64}
                    placeholder="How others will see you"
                  />
                </Field>
                <Field label="Join as" htmlFor="join-role">
                  <Select id="join-role" value={role} onChange={(event) => setRole(event.target.value as MeetingRole)}>
                    <option value="participant">Participant</option>
                    <option value="host">Host</option>
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-[var(--radius-control)] border border-line bg-surface-2/60 p-3">
                <label className="flex items-center justify-between gap-2 text-[12px] text-fg-soft">
                  <span className="flex items-center gap-2">
                    <Mic className="size-3.5 text-muted" /> Join with microphone
                  </span>
                  <Switch checked={withAudio} onCheckedChange={setWithAudio} aria-label="Join with microphone" />
                </label>
                <label className="flex items-center justify-between gap-2 text-[12px] text-fg-soft">
                  <span className="flex items-center gap-2">
                    <Video className="size-3.5 text-muted" /> Join with camera
                  </span>
                  <Switch checked={withVideo} onCheckedChange={setWithVideo} aria-label="Join with camera" />
                </label>
              </div>

              {error ? <p className="text-xs text-danger">{error}</p> : null}

              <div className="flex items-center gap-2 pt-1">
                <Button type="submit" variant="primary" disabled={joining || !sdkReady} className="min-w-32">
                  {joining ? <Loader2 className="animate-spin" /> : <LogIn />}
                  {joining ? 'Joining…' : 'Join meeting'}
                </Button>
                <span className="text-[11px] text-muted">
                  {sdkReady ? `Meeting IDs are 9 to 11 digits${meetingNumber.length ? ` · ${formatMeetingNumber(meetingNumber)}` : ''}` : 'Configure the SDK to enable joining'}
                </span>
              </div>
            </form>
          </PanelBody>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <PanelHeader
              title="Device check"
              icon={<Video />}
              action={
                <Button size="sm" variant="ghost" onClick={() => setPreviewOn((current) => !current)}>
                  {previewOn ? <VideoOff /> : <Video />}
                  {previewOn ? 'Stop' : 'Start'}
                </Button>
              }
            />
            <PanelBody className="space-y-3">
              <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface-2">
                <video
                  ref={preview.videoRef}
                  muted
                  playsInline
                  className={cn('size-full object-cover', settings.mirrorPreview && '-scale-x-100', (!preview.ready || !withVideo) && 'opacity-0')}
                />
                {!preview.ready || !withVideo ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
                    <Video className="size-5 text-muted" />
                    <p className="px-4 text-[11.5px] leading-relaxed text-muted">
                      {!withVideo ? 'Camera is off for this join.' : preview.error ?? 'Waiting for the camera…'}
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span className="flex items-center gap-1.5">
                    <Mic className="size-3" /> Microphone level
                  </span>
                  <span>{withAudio ? (mic.error ? 'unavailable' : 'live') : 'off'}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-75"
                    style={{ width: `${Math.min(100, Math.round(mic.level * 140))}%` }}
                  />
                </div>
                {mic.error ? <p className="text-[11px] text-danger">{mic.error}</p> : null}
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader
              title="Scheduled"
              icon={<CalendarDays />}
              action={scheduled.length > 0 ? <Badge>{scheduled.length}</Badge> : null}
            />
            <PanelBody className="space-y-1.5">
              {scheduled.length === 0 ? (
                <p className="px-1 py-3 text-[11.5px] leading-relaxed text-muted">
                  No meetings scheduled on this computer yet.
                </p>
              ) : (
                scheduled.map((entry) => (
                  <div key={entry.id} className="flex items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface-2/60 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-fg">{entry.topic}</p>
                      <p className="mt-0.5 text-[11px] text-muted">{formatDateTime(entry.startsAt)}</p>
                    </div>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Remove ${entry.topic}`}
                      onClick={() => void cancelScheduledMeeting(entry.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))
              )}
            </PanelBody>
          </Panel>
        </div>
      </div>

      <Panel className="mt-4">
        <PanelHeader
          title="Meeting history"
          icon={<Clock3 />}
          description="Recorded on this computer only, with the duration measured by Z-Meet."
          action={
            history.length > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => void clearHistory()}>
                <Trash2 /> Clear
              </Button>
            ) : null
          }
        />
        <PanelBody>
          {history.length === 0 ? (
            <EmptyState
              icon={<Clock3 />}
              title="No history yet"
              description="Meetings you join will be listed here. History is stored locally and can be cleared at any time."
            />
          ) : (
            <div className="overflow-hidden rounded-[var(--radius-control)] border border-line">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-surface-2 text-[10.5px] uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">Meeting</th>
                    <th className="px-3 py-2 font-medium">Started</th>
                    <th className="px-3 py-2 font-medium">Duration</th>
                    <th className="px-3 py-2 font-medium">Role</th>
                    <th className="px-3 py-2 text-right font-medium">Participants</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((record) => (
                    <tr key={record.id} className="border-t border-line">
                      <td className="px-3 py-2">
                        <p className="font-medium text-fg">{record.topic || `Meeting ${record.meetingNumber}`}</p>
                        <p className="font-mono text-[11px] text-muted">{formatMeetingNumber(record.meetingNumber)}</p>
                      </td>
                      <td className="px-3 py-2 text-fg-soft">{formatDateTime(record.startedAt)}</td>
                      <td className="px-3 py-2 text-fg-soft">{formatDuration(record.durationSeconds)}</td>
                      <td className="px-3 py-2">
                        <Badge tone={record.role === 'host' ? 'accent' : 'neutral'}>{record.role}</Badge>
                      </td>
                      <td className="px-3 py-2 text-right text-fg-soft">{record.participantCount || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PanelBody>
      </Panel>
    </div>
  );
}
