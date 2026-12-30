import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  Users,
  CircleAlert,
  Info,
  Loader2,
  Moon,
  Settings,
  Sun,
  UserRound,
  Video,
  Home as HomeIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { NavSection } from '../../shared/types';
import { CommandPalette, type PaletteAction } from './components/layout/command-palette';
import { Sidebar } from './components/layout/sidebar';
import { StatusBar } from './components/layout/statusbar';
import { TitleBar } from './components/layout/titlebar';
import { Toaster } from './components/ui/toaster';
import { TooltipProvider } from './components/ui/tooltip';
import { isPreviewMode } from './lib/bridge';
import { useHotkey } from './lib/hooks';
import { AboutScreen } from './screens/AboutScreen';
import { ContactsScreen } from './screens/ContactsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MeetingRoomScreen } from './screens/MeetingRoomScreen';
import { MeetingsScreen } from './screens/MeetingsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AppProvider, useApp } from './state/AppState';

function Shell(): React.ReactElement {
  const { ready, fatalError, settings, profile, session, sdk, app, updateSettings, bridge } = useApp();
  const [section, setSection] = useState<NavSection>('home');
  const [paletteOpen, setPaletteOpen] = useState(false);

  useHotkey({ key: 'k', ctrlOrCmd: true }, () => setPaletteOpen((open) => !open));
  useHotkey({ key: '1', ctrlOrCmd: true }, () => setSection('home'));
  useHotkey({ key: '2', ctrlOrCmd: true }, () => setSection('meetings'));
  useHotkey({ key: '3', ctrlOrCmd: true }, () => setSection('settings'));
  useHotkey({ key: '4', ctrlOrCmd: true }, () => setSection('profile'));

  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !session) setPaletteOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [session]);

  const toggleTheme = useCallback(() => {
    void updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  }, [settings.theme, updateSettings]);

  const paletteActions: PaletteAction[] = [
    { id: 'nav-home', group: 'Go to', label: 'Home', icon: <HomeIcon />, hint: 'Ctrl 1', run: () => setSection('home') },
    { id: 'nav-meetings', group: 'Go to', label: 'Meetings', icon: <Video />, hint: 'Ctrl 2', run: () => setSection('meetings') },
    { id: 'nav-contacts', group: 'Go to', label: 'Contacts', icon: <Users />, run: () => setSection('contacts') },
    { id: 'nav-settings', group: 'Go to', label: 'Settings', icon: <Settings />, hint: 'Ctrl 3', run: () => setSection('settings') },
    { id: 'nav-profile', group: 'Go to', label: 'Profile', icon: <UserRound />, hint: 'Ctrl 4', run: () => setSection('profile') },
    { id: 'nav-about', group: 'Go to', label: 'About and SDK status', icon: <Info />, run: () => setSection('about') },
    { id: 'theme', group: 'Actions', label: settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', icon: settings.theme === 'dark' ? <Sun /> : <Moon />, run: toggleTheme },
    { id: 'join', group: 'Actions', label: 'Join a meeting', icon: <Video />, run: () => setSection('meetings') },
    { id: 'schedule', group: 'Actions', label: 'Schedule a meeting', icon: <CalendarDays />, run: () => setSection('meetings') },
  ];

  if (fatalError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-bg px-8 text-center">
        <CircleAlert className="size-6 text-danger" />
        <h1 className="text-[15px] font-semibold text-fg">Z-Meet could not start</h1>
        <p className="max-w-md text-[12.5px] leading-relaxed text-muted">{fatalError}</p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex h-full items-center justify-center gap-2 bg-bg text-[12.5px] text-muted">
        <Loader2 className="size-4 animate-spin" /> Starting Z-Meet…
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-bg">
      <div className="flex min-h-0 flex-1">
        <Sidebar section={section} onNavigate={setSection} displayName={profile.displayName} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TitleBar
            onOpenSearch={() => setPaletteOpen(true)}
            onOpenNotifications={() => setSection('meetings')}
            previewBadge={isPreviewMode()}
            windowControls={{
              minimize: () => void bridge?.window.minimize(),
              toggleMaximize: () => void bridge?.window.toggleMaximize(),
              close: () => void bridge?.window.close(),
            }}
          />
          <main className="min-h-0 flex-1 overflow-y-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {section === 'home' ? <HomeScreen onNavigate={setSection} /> : null}
                {section === 'meetings' ? <MeetingsScreen onJoined={() => undefined} /> : null}
                {section === 'contacts' ? <ContactsScreen onNavigate={setSection} /> : null}
                {section === 'settings' ? <SettingsScreen /> : null}
                {section === 'profile' ? <ProfileScreen /> : null}
                {section === 'about' ? <AboutScreen /> : null}
              </motion.div>
            </AnimatePresence>
          </main>
          <StatusBar
            sdk={sdk}
            theme={settings.theme}
            version={app?.version ?? '—'}
            onToggleTheme={toggleTheme}
            onOpenSettings={() => setSection('settings')}
          />
        </div>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} actions={paletteActions} />
      {session?.active ? <MeetingRoomScreen onExit={() => setSection('home')} /> : null}
      <Toaster />
    </div>
  );
}

export function App(): React.ReactElement {
  return (
    <AppProvider>
      <TooltipProvider>
        <Shell />
      </TooltipProvider>
    </AppProvider>
  );
}
