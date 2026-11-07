import { memo } from 'react';
import {
  Activity,
  BatteryMedium,
  Cpu,
  Download,
  HardDrive,
  Info,
  LayoutDashboard,
  ListTree,
  MemoryStick,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  UserRound,
  Gauge,
  Gpu,
  type LucideIcon,
} from 'lucide-react';
import type { Theme } from '../../hooks/useTheme';
import type { ConnectionState } from '../../hooks/useSystemMetrics';
import type { Hue } from '../../lib/hues';
import { APP_VERSION } from '../../lib/version';
import StatusIndicator from '../common/StatusIndicator';
import BrandMark from './BrandMark';

export interface NavItem {
  id: string;
  label: string;
  hue: Hue;
  count?: number;
  /** Attention dot (the Updates tab when a new version exists). */
  badge?: boolean;
}

const ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  analytics: Activity,
  processes: ListTree,
  cpu: Cpu,
  ram: MemoryStick,
  gpu: Gpu,
  overlay: Gauge,
  storage: HardDrive,
  network: Network,
  battery: BatteryMedium,
  system: Info,
  updates: Download,
  about: UserRound,
};

interface SidebarProps {
  connection: ConnectionState;
  theme: Theme;
  onToggleTheme: () => void;
  items: NavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

// Destinations are grouped by what the person is trying to do; the order inside a group is the order on screen.
const GROUPS: { label: string; ids: readonly string[] }[] = [
  { label: 'Monitor', ids: ['overview', 'cpu', 'gpu', 'ram', 'storage', 'network', 'battery'] },
  { label: 'Insight', ids: ['analytics', 'processes', 'overlay'] },
  { label: 'Device', ids: ['system', 'updates', 'about'] },
];

/*
  Navigation rail: flat, full height, grouped. On narrow windows it becomes a bottom bar. The accent marks the
  current page; everything else stays neutral so the data is the only colourful thing on screen.
*/
function Sidebar({
  connection,
  theme,
  onToggleTheme,
  items,
  activeId,
  onNavigate,
  collapsed,
  onToggleCollapsed,
}: SidebarProps) {
  const ThemeIcon = theme === 'dark' ? Sun : Moon;
  const byId = new Map(items.map((i) => [i.id, i] as const));

  const renderItem = (item: NavItem) => {
    const Icon = ICONS[item.id] ?? Cpu;
    const active = activeId === item.id;
    return (
      <button
        key={item.id}
        type="button"
        title={collapsed ? item.label : undefined}
        onClick={() => onNavigate(item.id)}
        aria-current={active ? 'page' : undefined}
        aria-label={item.label}
        className={`relative flex h-9 w-full items-center gap-3 rounded-[var(--r-md)] px-3 text-[13px] transition-colors max-md:w-auto max-md:shrink-0 ${collapsed ? 'justify-center px-0' : ''} ${
          active ? 'bg-[var(--accent-soft)] font-semibold text-ink' : 'text-muted hover:bg-surface-2 hover:text-ink'
        }`}
      >
        {active && <span aria-hidden="true" className="absolute left-0 top-2 h-5 w-[3px] rounded-r-full bg-[var(--accent)] max-md:hidden" />}
        <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[var(--accent)]' : ''}`} strokeWidth={active ? 2.2 : 1.9} />
        {!collapsed && <span className="truncate max-md:hidden">{item.label}</span>}
        {item.badge && <span title="Update available" className={`h-2 w-2 shrink-0 rounded-full bg-[var(--accent)] ${collapsed ? 'absolute right-3 top-2' : 'ml-auto'}`} />}
        {!collapsed && item.count !== undefined && <span className="num ml-auto text-[11px] text-faint max-md:hidden">{item.count}</span>}
      </button>
    );
  };

  return (
    <aside
      className={`z-20 flex shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 max-md:fixed max-md:inset-x-2 max-md:bottom-2 max-md:h-14 max-md:w-auto max-md:flex-row max-md:items-center max-md:rounded-[var(--r-xl)] max-md:border max-md:px-2 ${
        collapsed ? 'w-[var(--rail-w-collapsed)]' : 'w-[var(--rail-w)]'
      }`}
    >
      <div className={`flex h-[73px] shrink-0 items-center gap-3 border-b border-line max-md:hidden ${collapsed ? 'justify-center' : 'px-5'}`}>
        <BrandMark />
        {!collapsed && (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[14px] font-semibold tracking-tight text-ink">System Info</span>
            <span className="num block text-[11px] text-faint">v{APP_VERSION}</span>
          </span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 max-md:flex max-md:gap-1 max-md:overflow-x-auto max-md:overflow-y-hidden max-md:py-0" aria-label="Sections">
        {GROUPS.map((group, gi) => (
          <div key={group.label} className={`max-md:flex max-md:gap-1 ${gi > 0 ? 'mt-4 max-md:mt-0' : ''}`}>
            {!collapsed && <div className="eyebrow mb-1.5 px-3 max-md:hidden">{group.label}</div>}
            {collapsed && gi > 0 && <div aria-hidden="true" className="mx-3 mb-2 border-t border-line max-md:hidden" />}
            <div className="space-y-0.5 max-md:flex max-md:space-y-0 max-md:gap-1">
              {group.ids.map((id) => byId.get(id)).filter((i): i is NavItem => i !== undefined).map(renderItem)}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-2 border-t border-line p-3 max-md:hidden">
        {!collapsed && (
          <div className="px-2">
            <StatusIndicator connection={connection} />
          </div>
        )}
        <div className={`flex items-center gap-1 ${collapsed ? 'flex-col' : ''}`}>
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`flex h-9 items-center justify-center gap-2 rounded-[var(--r-md)] text-[12px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink ${collapsed ? 'w-9' : 'flex-1'}`}
          >
            <ThemeIcon className="h-3.5 w-3.5" />
            {!collapsed && <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>}
          </button>
          <button
            type="button"
            onClick={onToggleCollapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--r-md)] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            {collapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
}

export default memo(Sidebar);
