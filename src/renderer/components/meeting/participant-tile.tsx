import { MicOff, Mic, Crown, UserRound } from 'lucide-react';
import type { Participant } from '../../../../shared/types';
import { cn } from '../../lib/cn';
import { initialsOf } from '../../lib/format';

export function ParticipantTile({
  participant,
  speaking,
}: {
  participant: Participant;
  speaking?: boolean;
}): React.ReactElement {
  return (
    <div
      className={cn(
        'relative flex aspect-video min-h-0 flex-col items-center justify-center gap-2 rounded-[var(--radius-control)] border bg-surface-2/70 p-2',
        speaking ? 'border-accent/60' : 'border-line',
      )}
    >
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-full border text-[12px] font-medium',
          participant.video ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line bg-surface-3 text-fg-soft',
        )}
      >
        {participant.displayName ? initialsOf(participant.displayName) : <UserRound className="size-4" />}
      </span>
      <div className="flex max-w-full items-center gap-1.5 px-1">
        <span className="truncate text-[11.5px] font-medium text-fg-soft">{participant.displayName}</span>
        {participant.role === 'host' ? <Crown className="size-3 shrink-0 text-accent" /> : null}
      </div>
      <span className="absolute right-1.5 top-1.5 text-muted">
        {participant.audio === 'muted' ? <MicOff className="size-3" /> : <Mic className="size-3" />}
      </span>
    </div>
  );
}
