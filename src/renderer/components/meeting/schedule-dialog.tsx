import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import { normalizeDisplayName, normalizeMeetingNumber } from '../../../../shared/validation';
import { useApp } from '../../state/AppState';
import { Button } from '../ui/button';
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '../ui/dialog';
import { Field, Input } from '../ui/input';

function defaultStart(): string {
  const date = new Date(Date.now() + 30 * 60_000);
  date.setSeconds(0, 0);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function ScheduleDialog({ trigger }: { trigger?: React.ReactNode }): React.ReactElement {
  const { profile, scheduleMeeting, notify } = useApp();
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState('');
  const [meetingNumber, setMeetingNumber] = useState(profile.personalMeetingNumber);
  const [password, setPassword] = useState('');
  const [startsAt, setStartsAt] = useState(defaultStart);
  const [duration, setDuration] = useState(30);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (): Promise<void> => {
    const topicCheck = normalizeDisplayName(topic);
    const idCheck = normalizeMeetingNumber(meetingNumber);
    if (!topicCheck.valid) {
      setError('Give the meeting a topic.');
      return;
    }
    if (!idCheck.valid) {
      setError(idCheck.error);
      return;
    }
    const when = new Date(startsAt);
    if (Number.isNaN(when.getTime())) {
      setError('Pick a valid start time.');
      return;
    }
    setSaving(true);
    setError(null);
    const created = await scheduleMeeting({
      topic: topicCheck.value,
      meetingNumber: idCheck.value,
      password,
      startsAt: when.toISOString(),
      durationMinutes: duration,
    });
    setSaving(false);
    if (created) {
      notify({ title: 'Meeting scheduled', description: `${created.topic} · ${new Date(created.startsAt).toLocaleString()}`, tone: 'success' });
      setOpen(false);
      setTopic('');
      setPassword('');
      setStartsAt(defaultStart());
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline">
            <CalendarPlus /> Schedule
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        title="Schedule a meeting"
        description="Z-Meet keeps the schedule on this computer. Meetings are joined with the ID you enter here."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button variant="primary" onClick={() => void submit()} disabled={saving}>
              {saving ? 'Saving…' : 'Add to schedule'}
            </Button>
          </>
        }
      >
        <Field label="Topic" htmlFor="schedule-topic">
          <Input
            id="schedule-topic"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="Design review"
            maxLength={120}
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Meeting ID" htmlFor="schedule-id" hint="9 to 11 digits">
            <Input
              id="schedule-id"
              value={meetingNumber}
              onChange={(event) => setMeetingNumber(event.target.value)}
              placeholder="123 456 7890"
              inputMode="numeric"
            />
          </Field>
          <Field label="Passcode" htmlFor="schedule-pass" hint="Optional">
            <Input
              id="schedule-pass"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              maxLength={32}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts" htmlFor="schedule-start">
            <Input
              id="schedule-start"
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
            />
          </Field>
          <Field label="Duration (minutes)" htmlFor="schedule-duration">
            <Input
              id="schedule-duration"
              type="number"
              min={5}
              max={600}
              step={5}
              value={duration}
              onChange={(event) => setDuration(Number.parseInt(event.target.value, 10) || 30)}
            />
          </Field>
        </div>
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </DialogContent>
    </Dialog>
  );
}
