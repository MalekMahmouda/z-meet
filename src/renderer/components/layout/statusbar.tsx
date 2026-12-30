import { Moon, Settings2, ShieldCheck, Sun } from 'lucide-react';
import type { SdkState, ThemeMode } from '../../../../shared/types';
import { cn } from '../../lib/cn';
import { StatusDot } from '../ui/badge';

export function StatusBar({
  sdk,
  theme,
  version,
  onToggleTheme,
  onOpenSettings,
}: {
  sdk: SdkState;
  theme: ThemeMode;
  version: string;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}): React.ReactElement {
  const sdkTone = sdk.status === 'ready' || sdk.status === 'in-meeting' ? 'accent' : sdk.status === 'error' ? 'danger' : 'neutral';
  const sdkLabel =
    sdk.status === 'ready' || sdk.status === 'in-meeting'
      ? 'Zoom SDK ready'
      : sdk.status === 'unavailable'
        ? 'Zoom SDK not installed'
        : sdk.status === 'unconfigured'
          ? 'Zoom credentials missing'
          : sdk.status === 'error'
            ? 'Zoom SDK error'
            : 'Zoom SDK idle';

  return (
    <footer className="flex h-8 shrink-0 items-center gap-4 border-t border-line bg-surface/50 px-4 text-[11px] text-muted">
      <span className="flex items-center gap-1.5">
        <ShieldCheck className="size-3 text-accent" />
        Local session
      </span>
      <span className="flex items-center gap-1.5">
        <StatusDot tone={sdkTone} />
        {sdkLabel}
      </span>
      <span className="ml-auto hidden truncate md:block">Z-Meet {version} · Zoom Meeting SDK</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className={cn(
            'flex size-6 items-center justify-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-fg',
          )}
        >
          {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="flex size-6 items-center justify-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <Settings2 className="size-3.5" />
        </button>
      </div>
    </footer>
  );
}
