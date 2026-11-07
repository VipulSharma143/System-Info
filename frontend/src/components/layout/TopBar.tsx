import type { ReactNode } from 'react';
import type { Hue } from '../../lib/hues';

interface TopBarProps {
  title: string;
  description?: string;
  hue?: Hue;
  action?: ReactNode;
}

/** Page header: the page name, its one-line purpose, and the live status controls on the right. */
export default function TopBar({ title, description, action }: TopBarProps) {
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line px-8 py-5 max-md:px-4">
      <div className="min-w-0">
        <h1 className="truncate text-[22px] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-0.5 truncate text-[13px] text-muted">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center">{action}</div>}
    </header>
  );
}
