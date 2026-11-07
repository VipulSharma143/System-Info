import type { ReactNode } from 'react';
import type { Theme } from '../../hooks/useTheme';
import type { ConnectionState } from '../../hooks/useSystemMetrics';
import type { Hue } from '../../lib/hues';
import Sidebar, { type NavItem } from './Sidebar';
import TopBar from './TopBar';

interface AppShellProps {
  connection: ConnectionState;
  theme: Theme;
  onToggleTheme: () => void;
  navItems: NavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  title: string;
  description?: string;
  hue: Hue;
  topBarAction?: ReactNode;
  children: ReactNode;
}

/** A full-bleed window: a flat navigation rail on the left, the page header and a scrolling content area on the right. */
export default function AppShell({ title, description, hue, topBarAction, children, ...rail }: AppShellProps) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg text-ink">
      <Sidebar
        connection={rail.connection}
        theme={rail.theme}
        onToggleTheme={rail.onToggleTheme}
        items={rail.navItems}
        activeId={rail.activeId}
        onNavigate={rail.onNavigate}
        collapsed={rail.collapsed}
        onToggleCollapsed={rail.onToggleCollapsed}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar title={title} description={description} hue={hue} action={topBarAction} />
        <main className="flex-1 overflow-y-auto pt-5 max-md:pb-24">{children}</main>
      </div>
    </div>
  );
}
