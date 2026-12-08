import { memo } from 'react';
import { Cpu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import type { ConnectionState } from '../../hooks/useSystemMetrics';
import { APP_VERSION } from '../../lib/version';
import StatusIndicator from '../common/StatusIndicator';
import BrandMark from './BrandMark';
import { NAV_GROUPS, NAV_ICONS, type NavItem } from './nav';

interface SidebarProps {
  connection: ConnectionState;
  items: NavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  hideOnDesktop?: boolean;
}

/**
 * Minimal architectural navigation rail. Collapses to a slim icon dock or converts to a bottom bar on narrow screens.
 */
function Sidebar({
  connection,
  items,
  activeId,
  onNavigate,
  collapsed,
  onToggleCollapsed,
  hideOnDesktop = false,
}: SidebarProps) {
  const byId = new Map(items.map((i) => [i.id, i] as const));

  const renderItem = (item: NavItem) => {
    const Icon = NAV_ICONS[item.id] ?? Cpu;
    const active = activeId === item.id;
    return (
      <button
        key={item.id}
        type="button"
        title={collapsed ? item.label : undefined}
        onClick={() => onNavigate(item.id)}
        aria-current={active ? 'page' : undefined}
        aria-label={item.label}
        className={`group relative flex h-8.5 w-full items-center gap-2.5 rounded-[var(--r-md)] px-2.5 text-[12.5px] transition-all duration-150 max-md:w-auto max-md:shrink-0 ${
          collapsed ? 'justify-center px-0' : ''
        } ${
          active
            ? 'bg-[var(--accent-soft)] font-semibold text-ink'
            : 'text-muted hover:bg-surface-2 hover:text-ink'
        }`}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1.5 h-5 w-[3px] rounded-r-full bg-[var(--accent)] max-md:hidden"
          />
        )}
        <Icon
          className={`h-[15px] w-[15px] shrink-0 transition-colors ${
            active ? 'text-[var(--accent)]' : 'text-muted group-hover:text-ink'
          }`}
          strokeWidth={active ? 2.2 : 1.85}
        />
        {!collapsed && <span className="truncate max-md:hidden">{item.label}</span>}
        {item.badge && (
          <span
            title="Update available"
            className={`h-2 w-2 shrink-0 rounded-full bg-[var(--accent)] ${
              collapsed ? 'absolute right-2.5 top-1.5' : 'ml-auto'
            }`}
          />
        )}
        {!collapsed && item.count !== undefined && (
          <span className="num ml-auto rounded-md bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-faint max-md:hidden">
            {item.count}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside
      className={`z-20 flex shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 max-md:fixed max-md:inset-x-2 max-md:bottom-2 max-md:h-14 max-md:w-auto max-md:flex-row max-md:items-center max-md:rounded-[var(--r-xl)] max-md:border max-md:px-2 max-md:shadow-[var(--shadow-pop)] ${
        hideOnDesktop ? 'hidden max-md:flex' : ''
      } ${collapsed ? 'w-[var(--rail-w-collapsed)]' : 'w-[var(--rail-w)]'}`}
    >
      <div
        className={`flex h-16 shrink-0 items-center gap-3 border-b border-line max-md:hidden ${
          collapsed ? 'justify-center' : 'px-4'
        }`}
      >
        <BrandMark size={30} />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13.5px] font-semibold tracking-tight text-ink">System Info</div>
            <div className="num text-[10.5px] text-faint">v{APP_VERSION}</div>
          </div>
        )}
      </div>

      <nav
        className="flex-1 overflow-y-auto px-2.5 py-3 max-md:flex max-md:gap-1 max-md:overflow-x-auto max-md:overflow-y-hidden max-md:py-0"
        aria-label="Sections"
      >
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.label} className={`max-md:flex max-md:gap-1 ${gi > 0 ? 'mt-4 max-md:mt-0' : ''}`}>
            {!collapsed && <div className="eyebrow mb-1.5 px-2.5 max-md:hidden">{group.label}</div>}
            {collapsed && gi > 0 && <div aria-hidden="true" className="mx-2.5 mb-2 border-t border-line max-md:hidden" />}
            <div className="space-y-0.5 max-md:flex max-md:gap-1 max-md:space-y-0">
              {group.ids
                .map((id) => byId.get(id))
                .filter((i): i is NavItem => i !== undefined)
                .map(renderItem)}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-2.5 max-md:hidden">
        <div className={`flex items-center gap-2 ${collapsed ? 'justify-center' : 'justify-between px-1.5'}`}>
          {!collapsed && <StatusIndicator connection={connection} />}
          <button
            type="button"
            onClick={onToggleCollapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--r-md)] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            {collapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
}

export default memo(Sidebar);
