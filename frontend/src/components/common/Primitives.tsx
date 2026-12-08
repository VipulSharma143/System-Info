import type { ReactNode } from 'react';
import { hueStyle, usageColor, type Hue } from '../../lib/hues';
import Figure from './Figure';

interface StatTileProps {
  label: string;
  value: ReactNode;
  unit?: string;
  detail?: ReactNode;
  percentForColor?: number;
  hue?: Hue;
}

export function StatTile({ label, value, unit, detail, percentForColor, hue = 'neutral' }: StatTileProps) {
  return (
    <div
      className="panel min-w-0 rounded-[var(--r-md)]"
      style={{ ...hueStyle(hue), padding: 'var(--pad-tile)' }}
    >
      <div className="eyebrow truncate">{label}</div>
      <div className="mt-1.5">
        <Figure
          size="sm"
          value={value}
          unit={unit}
          color={percentForColor !== undefined && percentForColor >= 70 ? usageColor(percentForColor) : undefined}
        />
      </div>
      {detail && <div className="mt-1.5 truncate text-[11.5px] text-faint">{detail}</div>}
    </div>
  );
}

export function InfoRow({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-line py-2 last:border-0">
      <span className="shrink-0 text-[12px] text-muted">{label}</span>
      <span className="min-w-0 truncate text-right text-[13px] font-medium text-ink">
        {value}
        {hint && <span className="ml-1.5 text-[11px] font-normal text-faint">{hint}</span>}
      </span>
    </div>
  );
}

export type BadgeTone = 'ok' | 'warn' | 'critical' | 'info' | 'muted';

const TONE: Record<BadgeTone, string> = {
  ok: 'var(--ok)',
  warn: 'var(--warn)',
  critical: 'var(--critical)',
  info: 'var(--info)',
  muted: 'var(--text-muted)',
};

export function Badge({ tone = 'muted', children, dot = true }: { tone?: BadgeTone; children: ReactNode; dot?: boolean }) {
  const color = TONE[tone];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-4"
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)` }}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />}
      {children}
    </span>
  );
}

export function Unavailable({ reason }: { reason?: string | null }) {
  return (
    <span className="text-[13px] font-normal text-faint" title={reason ?? undefined}>
      Unavailable
    </span>
  );
}

export function TileGrid({ children, cols = 4 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  const colClass =
    cols === 2 ? 'sm:grid-cols-2' : cols === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-4';
  return (
    <div className={`grid grid-cols-1 ${colClass}`} style={{ gap: 'var(--space-gap)' }}>
      {children}
    </div>
  );
}

export function SectionTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 pt-2">
      <h2 className="eyebrow">{title}</h2>
      {description && <p className="text-[12px] text-faint">{description}</p>}
    </div>
  );
}

export function ViewContainer({ children }: { children: ReactNode }) {
  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-col px-8 pb-10 pt-1 max-md:px-4"
      style={{ gap: 'var(--space-gap)' }}
    >
      {children}
    </div>
  );
}
