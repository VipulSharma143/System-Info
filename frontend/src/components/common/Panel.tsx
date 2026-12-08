import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { hueStyle, type Hue } from '../../lib/hues';

interface PanelProps {
  title?: string;
  meta?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
  hue?: Hue;
  variant?: 'default' | 'hero';
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  noPad?: boolean;
}

export default function Panel({
  title,
  meta,
  action,
  icon: Icon,
  hue = 'neutral',
  variant = 'default',
  children,
  className = '',
  bodyClassName = '',
  noPad = false,
}: PanelProps) {
  const hero = variant === 'hero';
  const hasHeader = Boolean(title || action);

  return (
    <section
      style={hueStyle(hue)}
      className={`panel min-w-0 ${hero ? 'panel--hero' : ''} ${noPad ? 'overflow-hidden' : ''} ${className}`}
    >
      {hasHeader && (
        <header
          className={`flex min-h-11 items-center justify-between gap-3 ${noPad ? 'border-b border-line' : ''}`}
          style={{
            paddingLeft: hero ? 'var(--pad-hero)' : 'var(--pad-panel)',
            paddingRight: hero ? 'var(--pad-hero)' : 'var(--pad-panel)',
            paddingTop: hero ? 'calc(var(--pad-hero) * 0.8)' : 'calc(var(--pad-panel) * 0.8)',
            paddingBottom: noPad ? 'calc(var(--pad-panel) * 0.65)' : undefined,
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && (
              <span className="glyph">
                <Icon className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
            )}
            {title && <h2 className="truncate text-[13px] font-semibold tracking-tight text-ink">{title}</h2>}
            {meta && <span className="truncate text-[11.5px] text-faint">{meta}</span>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div
        className={bodyClassName}
        style={
          noPad
            ? undefined
            : {
                paddingLeft: hero ? 'var(--pad-hero)' : 'var(--pad-panel)',
                paddingRight: hero ? 'var(--pad-hero)' : 'var(--pad-panel)',
                paddingBottom: hero ? 'var(--pad-hero)' : 'var(--pad-panel)',
                paddingTop: hasHeader ? '0.65rem' : hero ? 'var(--pad-hero)' : 'var(--pad-panel)',
              }
        }
      >
        {children}
      </div>
    </section>
  );
}
