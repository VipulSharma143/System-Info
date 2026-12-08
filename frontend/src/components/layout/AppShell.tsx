import type { ReactNode } from 'react';
import type { AppearanceApi } from '../../hooks/useAppearance';
import type { ConnectionState } from '../../hooks/useSystemMetrics';
import type { Hue } from '../../lib/hues';
import Sidebar from './Sidebar';
import type { NavItem } from './nav';
import TopBar from './TopBar';

interface AppShellProps {
  connection: ConnectionState;
  appearance: AppearanceApi;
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

/**
 * Full-bleed adaptive shell supporting Sidebar Rail, Slim Dock, and full-width Top Header layouts.
 */
export default function AppShell({
  title,
  description,
  hue,
  topBarAction,
  appearance,
  children,
  ...rail
}: AppShellProps) {
  const layout = appearance.settings.layout;
  const isTopNav = layout === 'topbar';
  const sidebarCollapsed = layout === 'dock' ? true : rail.collapsed;

  return (
    <div className="workspace-canvas flex h-screen w-full overflow-hidden text-ink">
      <Sidebar
        connection={rail.connection}
        items={rail.navItems}
        activeId={rail.activeId}
        onNavigate={rail.onNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => {
          if (layout === 'dock') {
            appearance.setLayout('rail');
            return;
          }
          rail.onToggleCollapsed();
        }}
        hideOnDesktop={isTopNav}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={title}
          description={description}
          hue={hue}
          action={topBarAction}
          appearance={appearance}
          isTopNav={isTopNav}
          navItems={rail.navItems}
          activeId={rail.activeId}
          onNavigate={rail.onNavigate}
        />
        <main className="flex-1 overflow-y-auto pt-5 max-md:pb-24">{children}</main>
      </div>
    </div>
  );
}
