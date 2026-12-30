import { CalendarClock, Users, Video } from 'lucide-react';
import { useMemo } from 'react';
import type { NavSection } from '../../../shared/types';
import { Avatar } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { EmptyState } from '../components/ui/empty-state';
import { Panel, PanelBody, PanelHeader } from '../components/ui/panel';
import { useApp } from '../state/AppState';
import { formatDateTime } from '../lib/format';

interface Contact {
  name: string;
  meetings: number;
  lastSeen: string;
}

export function ContactsScreen({ onNavigate }: { onNavigate: (section: NavSection) => void }): React.ReactElement {
  const { meetings, profile } = useApp();

  const contacts = useMemo<Contact[]>(() => {
    const found = new Map<string, Contact>();
    for (const meeting of meetings) {
      for (const name of meeting.participants ?? []) {
        const key = name.trim();
        if (!key || key === profile.displayName) continue;
        const existing = found.get(key);
        if (existing) {
          existing.meetings += 1;
          if (meeting.startedAt > existing.lastSeen) existing.lastSeen = meeting.startedAt;
        } else {
          found.set(key, { name: key, meetings: 1, lastSeen: meeting.startedAt });
        }
      }
    }
    return [...found.values()].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
  }, [meetings, profile.displayName]);

  return (
    <div className="mx-auto w-full max-w-[1000px] px-7 py-6">
      <header className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-fg">Contacts</h1>
          <p className="mt-1 text-[12.5px] text-muted">
            People you have met in meetings joined on this computer. Nothing leaves the machine.
          </p>
        </div>
        {contacts.length > 0 ? <Badge>{contacts.length} people</Badge> : null}
      </header>

      <Panel>
        <PanelHeader
          title="From your meetings"
          icon={<Users />}
          description="Built from the participant lists Z-Meet receives when a meeting ends."
          action={
            <Button size="sm" variant="ghost" onClick={() => onNavigate('meetings')}>
              Join a meeting
            </Button>
          }
        />
        <PanelBody>
          {contacts.length === 0 ? (
            <EmptyState
              icon={<Users />}
              title="No contacts yet"
              description="Join a meeting and the people in it appear here after you leave. Zoom account contacts are not imported: the Meeting SDK has no contacts API, and Z-Meet does not pretend otherwise."
              action={
                <Button size="sm" variant="secondary" onClick={() => onNavigate('meetings')}>
                  <Video /> Join a meeting
                </Button>
              }
            />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {contacts.map((contact) => (
                <li
                  key={contact.name}
                  className="flex items-center gap-3 rounded-[var(--radius-control)] border border-line bg-surface-2/60 px-3 py-2.5"
                >
                  <Avatar name={contact.name} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-fg">{contact.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                      <CalendarClock className="size-3" /> {formatDateTime(contact.lastSeen)}
                    </p>
                  </div>
                  <Badge tone="neutral">
                    {contact.meetings} {contact.meetings === 1 ? 'meeting' : 'meetings'}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </PanelBody>
      </Panel>
    </div>
  );
}
