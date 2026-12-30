import {
  ChevronDown,
  Crown,
  Expand,
  LayoutGrid,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MeetingView } from '../../../shared/types';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Dialog, DialogClose, DialogContent } from '../components/ui/dialog';
import { Tooltip } from '../components/ui/tooltip';
import { useApp } from '../state/AppState';
import { cn } from '../lib/cn';
import { formatClock, formatMeetingId } from '../lib/format';
import { useFullscreen, useNow } from '../lib/hooks';
import { playJoinSound, playLeaveSound } from '../lib/sounds';

export function MeetingRoomScreen({ onExit }: { onExit: () => void }): React.ReactElement | null {
  const { session, settings, sdk, control, notify, dismissSession } = useApp();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { isFullscreen, toggle } = useFullscreen(stageRef);
  const now = useNow(1000);
  const [panel, setPanel] = useState<'participants' | 'chat' | null>('participants');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [view, setView] = useState<MeetingView>(session?.view ?? 'gallery');
  const chatCount = useRef(session?.chat.length ?? 0);

  useEffect(() => {
    if (settings.notifications.joinLeaveSounds) playJoinSound();
    return () => {
      if (settings.notifications.joinLeaveSounds) playLeaveSound();
    };
    // Sounds fire once when the room opens and once when it closes.
  }, [settings.notifications.joinLeaveSounds]);

  useEffect(() => {
    const total = session?.chat.length ?? 0;
    if (total > chatCount.current && panel !== 'chat' && settings.notifications.chatMessages) {
      const last = session?.chat[total - 1];
      if (last) notify({ title: `Message from ${last.senderName}`, description: last.text.slice(0, 120), tone: 'default' });
    }
    chatCount.current = total;
  }, [session?.chat, panel, settings.notifications.chatMessages, notify]);

  if (!session) return null;

  const startedAt = session.startedAt ? new Date(session.startedAt).getTime() : now;
  const elapsed = Math.max(0, Math.round((now - startedAt) / 1000));
  const self = session.participants.find((participant) => participant.isSelf);

  const run = async (command: Parameters<typeof control>[0], failure: string): Promise<void> => {
    const result = await control(command);
    if (!result.ok) notify({ title: failure, description: result.error, tone: 'error' });
  };

  const leave = async (): Promise<void> => {
    await run({ action: 'leave' }, 'Could not leave the meeting');
    dismissSession();
    onExit();
  };

  const requestLeave = (): void => {
    if (settings.application.confirmLeave) setConfirmLeave(true);
    else void leave();
  };

  const sendChat = async (): Promise<void> => {
    const text = chatDraft.trim();
    if (!text) return;
    const result = await control({ action: 'send-chat', text });
    if (result.ok) setChatDraft('');
    else notify({ title: 'Message not sent', description: result.error, tone: 'error' });
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-bg">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-[13px] font-semibold text-fg">{session.topic ?? `Meeting ${formatMeetingId(session.meetingNumber ?? '')}`}</h1>
            <Badge tone={session.role === 'host' ? 'accent' : 'neutral'}>{session.role ?? 'participant'}</Badge>
          </div>
          <p className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
            <span className="font-mono">{formatMeetingId(session.meetingNumber ?? '')}</span>
            <span>·</span>
            <span className="tabular-nums">{formatClock(elapsed)}</span>
            <span>·</span>
            <span>{sdk.sdkVersion ? `Zoom SDK ${sdk.sdkVersion}` : 'Zoom SDK'}</span>
          </p>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <div className="flex items-center rounded-[var(--radius-control)] border border-line bg-surface-2 p-0.5">
            {(['gallery', 'speaker'] as MeetingView[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setView(option);
                  void run({ action: 'set-view', view: option }, 'Could not change the layout');
                }}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11.5px] font-medium capitalize transition-colors',
                  view === option ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg-soft',
                )}
              >
                {option === 'gallery' ? <LayoutGrid className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                {option}
              </button>
            ))}
          </div>
          <Button variant="danger" size="sm" onClick={requestLeave} className="gap-1.5">
            <PhoneOff className="size-3.5" /> Leave
          </Button>
          <Tooltip label={isFullscreen ? 'Exit full screen' : 'Full screen'}>
            <Button size="icon" variant="ghost" onClick={toggle} aria-label="Toggle full screen">
              {isFullscreen ? <Minimize2 /> : <Expand />}
            </Button>
          </Tooltip>
        </div>
      </header>

      {/* Zoom's Meeting SDK view is placed over this stage by the main
          process; the placeholder underneath only shows while it connects. */}
      <div ref={stageRef} className="relative flex min-h-0 flex-1 items-center justify-center bg-[#040807]">
        <p className="text-[12px] text-muted">Connecting to Zoom…</p>
      </div>
        {panel ? (
          <aside className="flex w-[300px] shrink-0 flex-col border-l border-line bg-surface/60">
            <div className="flex h-11 items-center justify-between border-b border-line px-3">
              <p className="text-[12px] font-medium text-fg">{panel === 'participants' ? `Participants · ${session.participants.length}` : 'Meeting chat'}</p>
              <Button size="icon-sm" variant="ghost" onClick={() => setPanel(null)} aria-label="Close panel">
                <ChevronDown className="size-4 rotate-[-90deg]" />
              </Button>
            </div>

            {panel === 'participants' ? (
              <div className="min-h-0 flex-1 overflow-y-auto p-2">
                {session.participants.map((participant) => (
                  <div key={participant.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface-2">
                    <span className="flex size-6 items-center justify-center rounded-full border border-line bg-surface-3 text-[10px] text-fg-soft">
                      {participant.displayName.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[12px] text-fg-soft">
                      {participant.displayName}
                      {participant.isSelf ? <span className="ml-1 text-muted">(you)</span> : null}
                    </span>
                    {participant.role === 'host' ? <Crown className="size-3 text-accent" /> : null}
                    {participant.audio === 'muted' ? <MicOff className="size-3 text-muted" /> : <Mic className="size-3 text-accent" />}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
                  {session.chat.length === 0 ? (
                    <p className="text-[11.5px] leading-relaxed text-muted">No messages yet. Chat is delivered by the Zoom meeting chat module.</p>
                  ) : (
                    session.chat.map((message) => (
                      <div key={message.id} className="rounded-md border border-line bg-surface-2 p-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] font-medium text-fg-soft">{message.senderName}</span>
                          <span className="text-[10px] text-muted">
                            {new Date(message.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] leading-relaxed text-fg">{message.text}</p>
                      </div>
                    ))
                  )}
                </div>
                <div className="border-t border-line p-2">
                  <div className="flex items-center gap-2">
                    <input
                      value={chatDraft}
                      onChange={(event) => setChatDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') void sendChat();
                      }}
                      placeholder="Message everyone"
                      className="h-9 flex-1 rounded-[var(--radius-control)] border border-line bg-surface-2 px-2.5 text-[12px] text-fg placeholder:text-muted focus:border-accent/60 focus:outline-none"
                    />
                    <Button size="sm" variant="primary" onClick={() => void sendChat()} disabled={!chatDraft.trim()}>
                      Send
                    </Button>
                  </div>
                </div>
              </>
            )}
          </aside>
        ) : null}

      <Dialog open={confirmLeave} onOpenChange={setConfirmLeave}>
        <DialogContent
          title="Leave this meeting?"
          description="You will leave the Zoom meeting and return to Z-Meet."
          footer={
            <>
              <DialogClose asChild>
                <Button variant="ghost">Stay</Button>
              </DialogClose>
              <Button variant="danger" onClick={() => void leave()}>
                Leave meeting
              </Button>
            </>
          }
        />
      </Dialog>

      <span className="sr-only" aria-live="polite">
        {self ? `${self.displayName} is in the meeting` : ''}
      </span>
    </div>
  );
}
