import { motion } from 'framer-motion';
import { Home, Info, Settings, User, Video } from 'lucide-react';
import type { NavSection } from '../../../../shared/types';
import { cn } from '../../lib/cn';
import { BrandLockup } from './brand';

const NAV: Array<{ id: NavSection; label: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'Home', icon: <Home /> },
  { id: 'meetings', label: 'Meetings', icon: <Video /> },
  { id: 'settings', label: 'Settings', icon: <Settings /> },
  { id: 'profile', label: 'Profile', icon: <User /> },
  { id: 'about', label: 'About', icon: <Info /> },
];

export function Sidebar({
  section,
  onNavigate,
  displayName,
}: {
  section: NavSection;
  onNavigate: (section: NavSection) => void;
  displayName: string;
}): React.ReactElement {
  return (
    <aside className="flex w-[236px] shrink-0 flex-col border-r border-line bg-surface/60">
      <div className="drag-region flex h-14 items-center px-5">
        <BrandLockup />
      </div>

      <nav className="mt-2 flex flex-col gap-0.5 px-3" aria-label="Main">
        {NAV.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-left text-[13px] transition-colors',
                active ? 'bg-accent-soft font-medium text-fg' : 'text-muted hover:bg-surface-2 hover:text-fg-soft',
              )}
            >
              {active ? (
                <motion.span
                  layoutId="nav-indicator"
                  className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-accent"
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                />
              ) : null}
              <span className={cn('[&_svg]:size-4', active ? 'text-accent' : '')}>{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 p-3">
        <div className="rounded-[var(--radius-control)] border border-line bg-surface-2/60 p-3">
          <p className="text-[11.5px] font-medium leading-snug text-fg-soft">
            Stay focused.
            <br />
            Stay productive.
          </p>
          <p className="mt-2 font-mono text-[11px] text-accent/80">&gt;_</p>
        </div>
        <div className="flex items-center gap-2 px-1 pb-1 text-[11px] text-muted">
          <span className="size-1.5 rounded-full bg-accent" />
          <span className="truncate">Signed in as {displayName || 'you'}</span>
        </div>
      </div>
    </aside>
  );
}
