import { Play, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../state/AppState';
import { Button } from '../ui/button';
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '../ui/dialog';

/**
 * Starting your own meeting needs a Zoom Access Key (ZAK) for the host account.
 * Z-Meet checks the configuration and says exactly what is missing instead of
 * offering a button that cannot work.
 */
export function StartDialog({
  trigger,
  onFallbackToJoin,
}: {
  trigger?: React.ReactNode;
  onFallbackToJoin?: () => void;
}): React.ReactElement {
  const { profile, settings, sdk, startMeeting, notify, initializeSdk } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ready = sdk.status === 'ready';

  const start = async (): Promise<void> => {
    setBusy(true);
    const result = await startMeeting({
      topic: 'Instant meeting',
      displayName: profile.displayName,
      withVideo: settings.joinWithVideo,
    });
    setBusy(false);
    if (result.ok) {
      setOpen(false);
      return;
    }
    notify({ title: 'Could not start the meeting', description: result.error, tone: 'error' });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? <Button variant="primary"><Play /> Start meeting</Button>}</DialogTrigger>
      <DialogContent
        title="Start a meeting"
        description="Z-Meet starts meetings through the Zoom Meeting SDK on your Zoom account."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="ghost">Close</Button>
            </DialogClose>
            {ready ? (
              <Button variant="primary" onClick={() => void start()} disabled={busy}>
                {busy ? 'Starting…' : 'Start now'}
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => void initializeSdk()}>
                Initialize SDK
              </Button>
            )}
          </>
        }
      >
        {ready ? (
          <div className="rounded-[var(--radius-control)] border border-line bg-surface-2 p-3 text-xs leading-relaxed text-fg-soft">
            Starting as host uses your Zoom Access Key. The meeting ID comes from ZOOM_PERSONAL_MEETING_ID in the app
            configuration.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-warning/30 bg-warning/10 p-3">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
              <div className="text-xs leading-relaxed text-fg-soft">
                <p className="font-medium text-fg">Host start is not configured</p>
                <p className="mt-1 text-muted">
                  Zoom needs an Access Key (ZAK) for your account before Z-Meet can open a meeting as host. Add
                  ZOOM_ZAK and ZOOM_PERSONAL_MEETING_ID to the app configuration, then initialize the SDK.
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Joining a meeting by ID works as a participant without a ZAK.
            </p>
            {onFallbackToJoin ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setOpen(false);
                  onFallbackToJoin();
                }}
              >
                Join with a meeting ID
              </Button>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
