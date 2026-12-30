import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Command, CornerDownLeft, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

export interface PaletteAction {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  actions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: PaletteAction[];
}): React.ReactElement {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return actions;
    return actions.filter((action) =>
      `${action.label} ${action.hint ?? ''} ${action.group}`.toLowerCase().includes(needle),
    );
  }, [actions, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
    }
  }, [open]);

  useEffect(() => {
    setIndex(0);
  }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  const runAt = (position: number): void => {
    const action = filtered[position];
    if (!action) return;
    onOpenChange(false);
    action.run();
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-[rgba(6,10,9,0.42)] backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-[18%] z-50 w-[min(92vw,560px)] -translate-x-1/2 overflow-hidden rounded-[var(--radius-panel)] border border-line bg-surface shadow-2xl"
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setIndex((current) => Math.min(current + 1, filtered.length - 1));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setIndex((current) => Math.max(current - 1, 0));
            } else if (event.key === 'Enter') {
              event.preventDefault();
              runAt(index);
            }
          }}
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <div className="flex items-center gap-2 border-b border-line px-4">
            <Search className="size-4 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search actions"
              className="h-12 flex-1 bg-transparent text-[13px] text-fg placeholder:text-muted focus:outline-none"
            />
            <span className="flex items-center gap-1 text-[10.5px] text-muted">
              <Command className="size-3" /> K
            </span>
          </div>
          <div ref={listRef} className="max-h-[320px] overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted">No actions match “{query}”.</p>
            ) : (
              filtered.map((action, position) => {
                const previous = filtered[position - 1];
                const showGroup = !previous || previous.group !== action.group;
                return (
                  <div key={action.id}>
                    {showGroup ? (
                      <p className="px-2.5 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.08em] text-muted">
                        {action.group}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      data-index={position}
                      onMouseEnter={() => setIndex(position)}
                      onClick={() => runAt(position)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[12.5px] transition-colors',
                        position === index ? 'bg-surface-2 text-fg' : 'text-fg-soft',
                      )}
                    >
                      <span className="text-muted [&_svg]:size-3.5">{action.icon}</span>
                      <span className="flex-1 truncate">{action.label}</span>
                      {action.hint ? <span className="text-[11px] text-muted">{action.hint}</span> : null}
                      {position === index ? <CornerDownLeft className="size-3 text-muted" /> : null}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
