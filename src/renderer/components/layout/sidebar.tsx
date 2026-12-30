import { motion } from 'framer-motion';
import { Home, Info, Settings, User, Users, Video } from 'lucide-react';
import type { NavSection } from '../../../../shared/types';
import { cn } from '../../lib/cn';
import { BrandLockup } from './brand';

const NAV: Array<{ id: NavSection; label: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'Home', icon: <Home /> },
  { id: 'meetings', label: 'Meetings', icon: <Video /> },
  { id: 'contacts', label: 'Contacts', icon: <Users /> },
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

      <div className="relative mt-auto space-y-3 p-3">
        <svg viewBox="0 0 220 90" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-16 h-24 w-full opacity-[0.5]">
          <defs>
            <linearGradient id="sidebar-ridge" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.05" />
              <stop offset="50%" stopColor="var(--accent)" stopOpacity="0.4" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <path d="M0 78 L28 52 L44 62 L70 30 L92 58 L112 44 L136 66 L160 40 L182 60 L206 48 L220 62" fill="none" stroke="url(#sidebar-ridge)" strokeWidth="1.2" />
          <path d="M0 88 L34 70 L58 76 L84 58 L108 72 L132 62 L158 74 L184 62 L208 70 L220 64" fill="none" stroke="url(#sidebar-ridge)" strokeWidth="0.9" strokeOpacity="0.6" />
        </svg>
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
