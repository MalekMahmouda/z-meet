import { Bell, Maximize2, Minus, Search, Square, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import { Kbd } from '../ui/kbd';

export function TitleBar({
  onOpenSearch,
  onOpenNotifications,
  windowControls,
  previewBadge,
}: {
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  windowControls: {
    minimize: () => void;
    toggleMaximize: () => void;
    close: () => void;
  };
  previewBadge?: boolean;
}): React.ReactElement {
  const [maximized, setMaximized] = useState(false);

  return (
    <header className="drag-region flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface/40 px-4">
      <button
        type="button"
        onClick={onOpenSearch}
        className="no-drag group flex h-9 w-[min(420px,42vw)] items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface-2 px-3 text-left text-[12.5px] text-muted transition-colors hover:border-line-strong hover:text-fg-soft"
      >
        <Search className="size-3.5" />
        <span className="flex-1 truncate">Search meetings, settings, actions</span>
        <Kbd>Ctrl K</Kbd>
      </button>

      {previewBadge ? (
        <span className="no-drag rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-[10.5px] font-medium text-warning">
          Preview mode
        </span>
      ) : null}

      <div className="ml-auto flex items-center gap-1">
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Notifications"
          className="no-drag flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <Bell className="size-4" />
        </button>
        <div className="mx-1 h-5 w-px bg-line" />
        <button
          type="button"
          onClick={windowControls.minimize}
          aria-label="Minimize"
          className="no-drag flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <Minus className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            windowControls.toggleMaximize();
            setMaximized((current) => !current);
          }}
          aria-label={maximized ? 'Restore' : 'Maximize'}
          className="no-drag flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          {maximized ? <Square className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        </button>
        <button
          type="button"
          onClick={windowControls.close}
          aria-label="Close"
          className={cn(
            'no-drag flex size-8 items-center justify-center rounded-md text-muted transition-colors',
            'hover:bg-danger hover:text-white',
          )}
        >
          <X className="size-4" />
        </button>
      </div>
    </header>
  );
}
