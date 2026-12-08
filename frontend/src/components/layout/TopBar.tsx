import type { ReactNode } from 'react';
import type { AppearanceApi } from '../../hooks/useAppearance';
import type { Hue } from '../../lib/hues';
import { APP_VERSION } from '../../lib/version';
import BrandMark from './BrandMark';
import QuickAppearanceMenu from './QuickAppearanceMenu';
import { NAV_ICONS, type NavItem } from './nav';

interface TopBarProps {
  title: string;
  description?: string;
  hue?: Hue;
  action?: ReactNode;
  appearance: AppearanceApi;
  isTopNav: boolean;
  navItems: NavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
}

/**
 * Clean workspace header. In `topbar` layout mode it hosts the brand and horizontal tab strip
 * across the top, keeping the entire viewport width clear for telemetry.
 */
export default function TopBar({
  title,
  description,
  action,
  appearance,
  isTopNav,
  navItems,
  activeId,
  onNavigate,
}: TopBarProps) {
  return (
    <header className="shrink-0 border-b border-line bg-[color-mix(in_srgb,var(--surface)_88%,transparent)] backdrop-blur-md">
      {isTopNav && (
        <div className="flex h-14 items-center justify-between gap-4 border-b border-line px-6 max-md:hidden">
          <div className="flex shrink-0 items-center gap-2.5">
            <BrandMark size={28} />
            <span className="text-[13.5px] font-semibold tracking-tight text-ink">System Info</span>
            <span className="num text-[10.5px] text-faint">v{APP_VERSION}</span>
          </div>

          <nav aria-label="Primary sections" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-2">
            {navItems.map((item) => {
              const Icon = NAV_ICONS[item.id];
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--r-md)] px-2.5 text-[12px] transition-colors ${
                    active
                      ? 'bg-[var(--accent-soft)] font-semibold text-ink'
                      : 'text-muted hover:bg-surface-2 hover:text-ink'
                  }`}
                >
                  {Icon && <Icon className={`h-3.5 w-3.5 ${active ? 'text-[var(--accent)]' : ''}`} />}
                  <span>{item.label}</span>
                  {item.badge && <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <QuickAppearanceMenu appearance={appearance} onOpenSettings={() => onNavigate('settings')} />
            {action}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-8 py-4 max-md:px-4">
        <div className="min-w-0">
          <h1 className="truncate text-[20px] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
          {description && <p className="mt-0.5 truncate text-[12.5px] text-muted">{description}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {!isTopNav && (
            <QuickAppearanceMenu appearance={appearance} onOpenSettings={() => onNavigate('settings')} />
          )}
          {!isTopNav && action}
        </div>
      </div>
    </header>
  );
}
