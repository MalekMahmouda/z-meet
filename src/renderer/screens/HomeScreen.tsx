import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Camera,
  Check,
  Clock3,
  Copy,
  Crown,
  Hash,
  Link2,
  Mic,
  Plus,
  Video,
  VideoOff,
  Wifi,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MeetingRecord, NavSection, ScheduledMeeting } from '../../../shared/types';
import { HeroBackdrop, HeroFigure } from '../components/layout/hero-backdrop';
import { ScheduleDialog } from '../components/meeting/schedule-dialog';
import { StartDialog } from '../components/meeting/start-dialog';
import { Badge } from '../components/ui/badge';
import { Avatar } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { EmptyState } from '../components/ui/empty-state';
import { Panel, PanelBody, PanelHeader } from '../components/ui/panel';
import { Tooltip } from '../components/ui/tooltip';
import { useApp } from '../state/AppState';
import { cn } from '../lib/cn';
import { formatDateTime, formatDuration, formatMeetingId, formatRelative, formatTime } from '../lib/format';
import { useCameraPreview, useClipboard, useMediaDevices, useMicLevel, useNow } from '../lib/hooks';

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 5) return 'Working late';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function HomeScreen({ onNavigate }: { onNavigate: (section: NavSection) => void }): React.ReactElement {
  const { profile, meetings, scheduled, sdk, settings, refreshSdk } = useApp();
  const copy = useClipboard();
  const now = useNow(30_000);
  const [copied, setCopied] = useState<string | null>(null);
  const [previewOn, setPreviewOn] = useState(true);
  const { devices } = useMediaDevices();
  const cameraId = settings.videoInputId ?? devices.find((device) => device.kind === 'videoinput')?.deviceId ?? null;
  const micId = settings.audioInputId ?? devices.find((device) => device.kind === 'audioinput')?.deviceId ?? null;
  const preview = useCameraPreview(cameraId, previewOn);
  const mic = useMicLevel(micId, previewOn);
  const audioLabel = mic.error ? 'microphone unavailable' : mic.level > 0.04 ? 'microphone live' : 'microphone idle';

  const upcoming = useMemo(
    () =>
      scheduled
        .filter((entry) => new Date(entry.startsAt).getTime() > now - 60 * 60_000)
        .slice(0, 3),
    [scheduled, now],
  );
  const recent = meetings.slice(0, 4);
  const firstName = profile.displayName.trim().split(/\s+/)[0] ?? 'there';
  const meetingId = profile.personalMeetingNumber;

  const copyValue = async (key: string, value: string): Promise<void> => {
    if (!value) return;
    const ok = await copy(value);
    if (!ok) return;
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1600);
  };

  return (
    <div className="mx-auto w-full max-w-[1180px] px-7 py-6">
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_228px]">
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative overflow-hidden rounded-[var(--radius-panel)] border border-line bg-surface"
      >
        <HeroBackdrop className="pointer-events-none absolute inset-y-0 right-0 h-full w-[64%] opacity-90 [mask-image:linear-gradient(to_right,transparent,black_22%)]" />
        <HeroFigure className="pointer-events-none absolute -bottom-1 right-6 hidden h-[184px] w-[284px] opacity-95 lg:block" />
        <div className="relative flex flex-col gap-6 px-7 py-7">
          <div className="max-w-[520px]">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.1em] text-muted">
              {greeting(new Date(now))}
            </p>
            <h1 className="mt-2 text-[38px] font-semibold leading-[1.08] tracking-[-0.035em] text-fg">
              Welcome back,
              <br />
              <span className="bg-gradient-to-r from-accent to-accent/70 bg-clip-text text-transparent">{firstName}</span>
            </h1>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted">
              One workspace for your Zoom meetings: start, join and schedule without leaving Z-Meet.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <StartDialog
                onFallbackToJoin={() => onNavigate('meetings')}
                trigger={
                  <Button variant="primary" size="lg">
                    <Video /> Start meeting
                  </Button>
                }
              />
              <Button variant="secondary" size="lg" onClick={() => onNavigate('meetings')}>
                <ArrowRight /> Join meeting
              </Button>
              <ScheduleDialog
                trigger={
                  <Button variant="outline" size="lg">
                    <CalendarDays /> Schedule
                  </Button>
                }
              />
            </div>
          </div>

        </div>
      </motion.section>

        <div className="flex flex-col items-center justify-center rounded-[var(--radius-panel)] border border-line bg-surface p-4 text-center">
          <div className="relative mx-auto w-fit">
            <Avatar name={profile.displayName || 'Z'} src={profile.avatarDataUrl} size={56} className="text-[16px]" />
            <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface-2 bg-accent" />
          </div>
          <p className="mt-3 truncate text-[13px] font-semibold text-fg">{profile.displayName || 'Your profile'}</p>
          <p className="mt-0.5 flex items-center justify-center gap-1 text-[10.5px] font-medium uppercase tracking-[0.08em] text-accent">
            <Crown className="size-3" /> {profile.role || 'Host'}
          </p>
          <Button size="sm" variant="secondary" className="mt-3 w-full" onClick={() => onNavigate('profile')}>
            Account settings <ArrowRight />
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Personal meeting info" icon={<Hash />} />
          <PanelBody className="space-y-3">
            {meetingId ? (
              <>
                <div className="rounded-[var(--radius-control)] border border-line bg-surface-2 p-3">
                  <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">Meeting ID</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[15px] font-medium tracking-[0.02em] text-fg">
                      {formatMeetingId(meetingId)}
                    </span>
                    <Tooltip label={copied === 'pmi' ? 'Copied' : 'Copy meeting ID'}>
                      <Button size="icon-sm" variant="ghost" onClick={() => void copyValue('pmi', meetingId)} aria-label="Copy meeting ID">
                        {copied === 'pmi' ? <Check /> : <Copy />}
                      </Button>
                    </Tooltip>
                  </div>
                </div>
                {profile.personalLink ? (
                  <div className="rounded-[var(--radius-control)] border border-line bg-surface-2 p-3">
                    <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">Personal link</p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] text-fg-soft">{profile.personalLink}</span>
                      <Tooltip label={copied === 'link' ? 'Copied' : 'Copy link'}>
                        <Button size="icon-sm" variant="ghost" onClick={() => void copyValue('link', profile.personalLink)} aria-label="Copy personal link">
                          {copied === 'link' ? <Check /> : <Link2 />}
                        </Button>
                      </Tooltip>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <EmptyState
                icon={<Hash />}
                title="No meeting ID saved"
                description="Add your personal meeting ID in your profile so Z-Meet can fill it in when you start or share a meeting."
                action={
                  <Button size="sm" variant="secondary" onClick={() => onNavigate('profile')}>
                    Open profile
                  </Button>
                }
              />
            )}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Upcoming meetings"
            icon={<CalendarDays />}
            action={
              <Button size="sm" variant="ghost" onClick={() => onNavigate('meetings')}>
                View all
              </Button>
            }
          />
          <PanelBody className="space-y-2">
            {upcoming.length === 0 ? (
              <EmptyState
                icon={<CalendarDays />}
                title="Nothing scheduled"
                description="Scheduled meetings you add in Z-Meet appear here with a reminder before they start."
                action={<ScheduleDialog trigger={<Button size="sm" variant="secondary"><Plus /> Schedule one</Button>} />}
              />
            ) : (
              upcoming.map((entry) => <UpcomingRow key={entry.id} entry={entry} onJoin={() => onNavigate('meetings')} />)
            )}
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Live preview"
            icon={<Camera />}
            action={
              <Button size="sm" variant="ghost" onClick={() => setPreviewOn((current) => !current)}>
                {previewOn ? <VideoOff /> : <Video />}
                {previewOn ? 'Stop' : 'Start'}
              </Button>
            }
          />
          <PanelBody className="space-y-2">
            <div className="relative aspect-video overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface-2">
              <video
                ref={preview.videoRef}
                muted
                playsInline
                className={cn('size-full object-cover', settings.mirrorPreview && '-scale-x-100', !preview.ready && 'opacity-0')}
              />
              {!preview.ready ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4 text-center">
                  <Video className="size-4 text-muted" />
                  <p className="text-[11px] leading-relaxed text-muted">{preview.error ?? 'Camera is off'}</p>
                </div>
              ) : null}
              <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white/85">
                <Mic className="size-2.5" /> {audioLabel}
              </div>
            </div>
            <p className="text-[10.5px] leading-relaxed text-muted">
              Local camera and microphone, nothing sent anywhere. This is the same device the join form uses.
            </p>
          </PanelBody>
        </Panel>
      </div>
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title="Recent meetings"
            icon={<Clock3 />}
            action={
              meetings.length > 0 ? (
                <Button size="sm" variant="ghost" onClick={() => onNavigate('meetings')}>
                  History
                </Button>
              ) : null
            }
          />
          <PanelBody className="space-y-1.5">
            {recent.length === 0 ? (
              <EmptyState
                icon={<Video />}
                title="No meetings yet"
                description={
                  settings.privacy.storeMeetingHistory
                    ? 'Meetings you join through Z-Meet are listed here with their real duration.'
                    : 'Meeting history is turned off in Privacy settings, so nothing is recorded.'
                }
                action={
                  <Button size="sm" variant="secondary" onClick={() => onNavigate('meetings')}>
                    Join a meeting
                  </Button>
                }
              />
            ) : (
              recent.map((record) => <RecentRow key={record.id} record={record} />)
            )}
          </PanelBody>
        </Panel>

        <div className="space-y-4">
        <Panel>
          <PanelHeader title="Quick tools" icon={<Wifi />} />
          <PanelBody>
            <div className="grid grid-cols-2 gap-2">
              <QuickToolButton icon={<Video />} label="Join by ID" onClick={() => onNavigate('meetings')} />
              <ScheduleDialog trigger={<QuickToolButton icon={<CalendarDays />} label="Schedule" />} />
              <QuickToolButton icon={<Camera />} label="Test camera" onClick={() => onNavigate('settings')} />
              <QuickToolButton icon={<Hash />} label="Meeting ID" onClick={() => onNavigate('profile')} />
            </div>
          </PanelBody>
        </Panel>

        <Panel>
          <PanelHeader
            title="Zoom SDK"
            icon={<Wifi />}
            action={
              <Button size="sm" variant="ghost" onClick={() => void refreshSdk()}>
                Re-check
              </Button>
            }
          />
          <PanelBody className="space-y-3">
            <dl className="space-y-2 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Status</dt>
                <dd>
                  <Badge tone={sdk.status === 'ready' || sdk.status === 'in-meeting' ? 'accent' : sdk.status === 'error' ? 'danger' : 'neutral'}>
                    {sdkLabel(sdk.status)}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Credentials</dt>
                <dd className="text-fg-soft">{sdk.credentialsConfigured ? 'Configured' : 'Missing'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Version</dt>
                <dd className="font-mono text-[11.5px] text-fg-soft">{sdk.sdkVersion ?? 'not loaded'}</dd>
              </div>
            </dl>
            <Button size="sm" variant="secondary" className="w-full" onClick={() => onNavigate('about')}>
              SDK details and setup
            </Button>
          </PanelBody>
        </Panel>
        </div>
      </div>
    </div>
  );
}

function sdkLabel(status: string): string {
  switch (status) {
    case 'ready':
      return 'Ready';
    case 'in-meeting':
      return 'In a meeting';
    case 'joining':
      return 'Joining';
    case 'authorizing':
      return 'Authorizing';
    case 'initializing':
      return 'Starting';
    case 'unavailable':
      return 'Not installed';
    case 'unconfigured':
      return 'Not configured';
    case 'error':
      return 'Error';
    default:
      return 'Idle';
  }
}

function UpcomingRow({ entry, onJoin }: { entry: ScheduledMeeting; onJoin: () => void }): React.ReactElement {
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-control)] border border-line bg-surface-2/60 px-3 py-2.5">
      <div className="flex h-9 w-9 flex-col items-center justify-center rounded-md border border-line bg-surface text-[10px] leading-none text-muted">
        <span className="font-semibold text-fg-soft">{formatTime(entry.startsAt).slice(0, 2)}</span>
        <span className="mt-0.5">{formatTime(entry.startsAt).slice(3)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-medium text-fg">{entry.topic}</p>
        <p className="mt-0.5 text-[11px] text-muted">
          {formatRelative(entry.startsAt)} · {formatDateTime(entry.startsAt)}
        </p>
      </div>
      <Button size="sm" variant="secondary" onClick={onJoin}>
        Join
      </Button>
    </div>
  );
}

function RecentRow({ record }: { record: MeetingRecord }): React.ReactElement {
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-control)] px-2 py-2 transition-colors hover:bg-surface-2">
      <div className="flex size-8 items-center justify-center rounded-md border border-line bg-surface-2 text-muted">
        <Video className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-medium text-fg">{record.topic || `Meeting ${record.meetingNumber}`}</p>
        <p className="mt-0.5 text-[11px] text-muted">
          {formatDateTime(record.startedAt)} · {formatDuration(record.durationSeconds)}
        </p>
      </div>
      <Badge tone={record.role === 'host' ? 'accent' : 'neutral'}>{record.role === 'host' ? 'Host' : 'Guest'}</Badge>
      <span className="w-14 text-right text-[11px] text-muted">
        {record.participantCount > 0 ? `${record.participantCount} in call` : '—'}
      </span>
    </div>
  );
}

function QuickToolButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface-2/60 px-2 py-3 text-[11.5px] font-medium text-fg-soft',
        'transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-fg [&_svg]:size-4',
      )}
    >
      <span className="text-accent">{icon}</span>
      {label}
    </button>
  );
}
