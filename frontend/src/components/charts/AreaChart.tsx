import { memo, useId, useRef, useState } from 'react';
import { smoothPath } from './path';

export interface ChartSeries {
  label: string;
  color: string;
  points: readonly number[];
}

interface AreaChartProps {
  series: readonly ChartSeries[];
  /** Top of the y-axis: a number (100 for percentages) or "auto" to fit the data's own peak. */
  max?: number | 'auto';
  height?: number;
  /** Formats axis labels and the hover read-out, e.g. (v) => `${v.toFixed(0)}%`. */
  format?: (value: number) => string;
  /** Left and right captions of the time axis, e.g. ['2 min ago', 'now']. */
  span?: readonly [string, string];
  /** Fill under each line (area chart) or lines only (line chart). */
  fill?: boolean;
}

const W = 600;
const GRID = [0, 0.5, 1] as const;

/*
  Live line / area chart in plain SVG: no chart library, no timers. It re-renders only when its series change
  (memo) and tracks the pointer only while the pointer is over it. The y-labels are HTML so text stays crisp
  while the paths stretch with the container.
*/
function AreaChart({ series, max = 100, height = 140, format = (v) => v.toFixed(0), span, fill = true }: AreaChartProps) {
  const gradientId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const length = Math.max(0, ...series.map((s) => s.points.length));
  if (length < 2) {
    return (
      <div style={{ height }} className="flex items-center justify-center rounded-[var(--r-md)] bg-surface-2 text-[12px] text-faint">
        Collecting data…
      </div>
    );
  }

  const peak = Math.max(...series.flatMap((s) => s.points));
  const ceiling = max === 'auto' ? Math.max(peak * 1.2, 1e-9) : max;
  const pad = 3;
  const usable = height - pad * 2;
  const step = W / (length - 1);
  const y = (v: number) => pad + usable - (Math.min(Math.max(v, 0), ceiling) / ceiling) * usable;

  const lines = series.map((s) => {
    // Series shorter than the longest one (history still filling) are right-aligned, so "now" lines up.
    const offset = length - s.points.length;
    const coords = s.points.map((p, i) => [(i + offset) * step, y(p)] as const);
    return { s, path: smoothPath(coords), last: coords[coords.length - 1], offset };
  });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setHover(Math.round(ratio * (length - 1)));
  };

  const hoverX = hover === null ? null : (hover / (length - 1)) * 100;

  return (
    <div>
      <div
        ref={box}
        className="relative touch-none"
        style={{ height }}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={series.map((s) => `${s.label}: ${format(s.points[s.points.length - 1] ?? 0)}`).join(', ')}
      >
        <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} preserveAspectRatio="none" className="block overflow-visible" aria-hidden="true">
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.label} id={`${gradientId}${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {GRID.map((g) => (
            <line key={g} x1="0" x2={W} y1={pad + usable * g} y2={pad + usable * g} stroke="var(--line)" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray={g === 1 ? undefined : '3 5'} />
          ))}
          {fill &&
            lines.map(({ s, path, last, offset }, i) => (
              <path key={`f${s.label}`} d={`${path} L${last[0]},${height} L${offset * step},${height} Z`} fill={`url(#${gradientId}${i})`} />
            ))}
          {lines.map(({ s, path }) => (
            <path key={s.label} d={path} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
          {hoverX !== null && <line x1={(hoverX / 100) * W} x2={(hoverX / 100) * W} y1="0" y2={height} stroke="var(--line-strong)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
        </svg>

        {/* Axis labels sit on the grid lines, inside the plot, so the chart keeps its full width. */}
        {GRID.map((g) => (
          <span key={g} className="num pointer-events-none absolute left-0 -translate-y-1/2 rounded bg-[color-mix(in_srgb,var(--surface)_80%,transparent)] px-1 text-[10px] text-faint" style={{ top: `${((pad + usable * g) / height) * 100}%` }}>
            {format(ceiling * (1 - g))}
          </span>
        ))}

        {hover !== null && hoverX !== null && (
          <div
            className="pointer-events-none absolute top-1 z-10 min-w-24 rounded-[var(--r-sm)] border border-line-strong bg-surface-3 px-2.5 py-1.5 text-[11px] shadow-lg"
            style={{ left: `${hoverX}%`, transform: hoverX > 60 ? 'translateX(calc(-100% - 10px))' : 'translateX(10px)' }}
          >
            {series.map((s) => {
              const v = s.points[hover - (length - s.points.length)];
              return (
                <div key={s.label} className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.label}
                  </span>
                  <span className="num font-medium text-ink">{v === undefined ? '—' : format(v)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {span && (
        <div className="mt-1.5 flex justify-between text-[11px] text-faint">
          <span>{span[0]}</span>
          <span>{span[1]}</span>
        </div>
      )}
    </div>
  );
}

export default memo(AreaChart);
