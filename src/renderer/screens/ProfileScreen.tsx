import { Check, ImagePlus, Save, UserRound } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { isValidTimezone, normalizeDisplayName, normalizeMeetingNumber } from '../../../shared/validation';
import { Avatar } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { Field, Input, Select } from '../components/ui/input';
import { Panel, PanelBody, PanelHeader } from '../components/ui/panel';
import { useApp } from '../state/AppState';
import { cn } from '../lib/cn';

const MAX_AVATAR_BYTES = 1_500_000;

export function ProfileScreen(): React.ReactElement {
  const { profile, updateProfile, notify, settings } = useApp();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [email, setEmail] = useState(profile.email);
  const [role, setRole] = useState(profile.role);
  const [timezone, setTimezone] = useState(profile.timezone);
  const [meetingNumber, setMeetingNumber] = useState(profile.personalMeetingNumber);
  const [personalLink, setPersonalLink] = useState(profile.personalLink);
  const [avatar, setAvatar] = useState<string | null>(profile.avatarDataUrl);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setEmail(profile.email);
    setRole(profile.role);
    setTimezone(profile.timezone);
    setMeetingNumber(profile.personalMeetingNumber);
    setPersonalLink(profile.personalLink);
    setAvatar(profile.avatarDataUrl);
  }, [profile]);

  const timezones = useMemo(() => {
    const values = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [profile.timezone];
    return values.includes(profile.timezone) ? values : [profile.timezone, ...values];
  }, [profile.timezone]);

  const dirty =
    displayName !== profile.displayName ||
    email !== profile.email ||
    role !== profile.role ||
    timezone !== profile.timezone ||
    meetingNumber !== profile.personalMeetingNumber ||
    personalLink !== profile.personalLink ||
    avatar !== profile.avatarDataUrl;

  const onPickAvatar = (file: File | null): void => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError('That image is larger than 1.5 MB. Choose a smaller one.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAvatar(typeof reader.result === 'string' ? reader.result : null);
      setError(null);
    };
    reader.onerror = () => setError('The image could not be read.');
    reader.readAsDataURL(file);
  };

  const save = async (): Promise<void> => {
    const nameCheck = normalizeDisplayName(displayName);
    if (!nameCheck.valid) {
      setError(nameCheck.error);
      return;
    }
    if (meetingNumber && !normalizeMeetingNumber(meetingNumber).valid) {
      setError('A personal meeting ID has 9 to 11 digits.');
      return;
    }
    if (!isValidTimezone(timezone)) {
      setError('Choose a valid timezone.');
      return;
    }
    setSaving(true);
    setError(null);
    await updateProfile({
      displayName: nameCheck.value,
      email: email.trim(),
      role: role.trim() || 'Host',
      timezone,
      personalMeetingNumber: meetingNumber.replace(/\D/g, ''),
      personalLink: personalLink.trim(),
      avatarDataUrl: avatar,
    });
    setSaving(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
    notify({ title: 'Profile saved', tone: 'success' });
  };

  return (
    <div className="mx-auto w-full max-w-[900px] px-7 py-6">
      <header className="mb-5">
        <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-fg">Profile</h1>
        <p className="mt-1 text-[12.5px] text-muted">How you appear in Z-Meet. This profile stays on this computer and fills in the join form.</p>
      </header>

      <Panel>
        <PanelHeader title="Your details" icon={<UserRound />} />
        <PanelBody className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar name={displayName || 'Z'} src={avatar} size={64} className="text-[18px]" />
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => onPickAvatar(event.target.files?.[0] ?? null)}
              />
              <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                <ImagePlus /> Upload picture
              </Button>
              {avatar ? (
                <Button size="sm" variant="ghost" onClick={() => setAvatar(null)}>
                  Remove
                </Button>
              ) : null}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Display name" htmlFor="profile-name">
              <Input id="profile-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={64} />
            </Field>
            <Field label="Email" htmlFor="profile-email" hint="Optional, used only for your own reference.">
              <Input id="profile-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={120} />
            </Field>
            <Field label="Role label" htmlFor="profile-role" hint="Shown next to your name.">
              <Input id="profile-role" value={role} onChange={(event) => setRole(event.target.value)} maxLength={40} />
            </Field>
            <Field label="Timezone" htmlFor="profile-timezone">
              <Select id="profile-timezone" value={timezone} onChange={(event) => setTimezone(event.target.value)}>
                {timezones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replace(/_/g, ' ')}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Personal meeting ID" htmlFor="profile-pmi" hint="Fills the schedule form and the home card.">
              <Input
                id="profile-pmi"
                value={meetingNumber}
                onChange={(event) => setMeetingNumber(event.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="1234567890"
                inputMode="numeric"
              />
            </Field>
            <Field label="Personal link" htmlFor="profile-link" hint="Optional, for your own copy button.">
              <Input
                id="profile-link"
                value={personalLink}
                onChange={(event) => setPersonalLink(event.target.value)}
                placeholder="https://zoom.us/j/1234567890"
                maxLength={200}
              />
            </Field>
          </div>

          {error ? <p className="text-xs text-danger">{error}</p> : null}

          <div className="flex items-center gap-3">
            <Button variant="primary" onClick={() => void save()} disabled={!dirty || saving}>
              <Save /> {saving ? 'Saving…' : 'Save changes'}
            </Button>
            {saved ? (
              <span className="flex items-center gap-1.5 text-[11.5px] text-accent">
                <Check className="size-3.5" /> Saved
              </span>
            ) : null}
            <span className={cn('text-[11px] text-muted', settings.privacy.storeMeetingHistory ? '' : '')}>
              {dirty ? 'Unsaved changes' : ''}
            </span>
          </div>
        </PanelBody>
      </Panel>
    </div>
  );
}
