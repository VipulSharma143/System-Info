import { memo, type ReactNode } from 'react';

export interface BarRow {
  label: ReactNode;
  value: number;
  /** Text printed at the end of the row; defaults to the value. */
  display?: ReactNode;
  color?: string;
}

interface BarListProps {
  rows: readonly BarRow[];
  /** Full-scale value; defaults to the largest row. */
  max?: number;
}

/** Horizontal comparison bars: one label, one bar, one figure per row. */
function BarList({ rows, max }: BarListProps) {
  const scale = max ?? Math.max(1e-9, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={i} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-[12px]">
          <span className="truncate text-muted">{r.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-surface-3">
            <span className="block h-full rounded-full transition-[width] duration-500 ease-out" style={{ width: `${Math.min(100, (r.value / scale) * 100)}%`, backgroundColor: r.color ?? 'var(--accent)' }} />
          </span>
          <span className="num min-w-12 text-right font-medium text-ink">{r.display ?? r.value}</span>
        </li>
      ))}
    </ul>
  );
}

export default memo(BarList);
