import { memo, type ReactNode } from 'react';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutProps {
  segments: readonly DonutSegment[];
  size?: number;
  thickness?: number;
  /** Printed in the hole (usually the headline figure). */
  center?: ReactNode;
}

/** Proportional breakdown. Segments are drawn as stroked arcs of one circle: cheap, crisp, no path maths. */
function Donut({ segments, size = 160, thickness = 14, center }: DonutProps) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = total > 0 && segments.filter((s) => s.value > 0).length > 1 ? 2 : 0;

  const lengths = segments.map((s) => (total > 0 ? (Math.max(0, s.value) / total) * circumference : 0));
  const arcs = segments.map((s, i) => ({ ...s, length: lengths[i], offset: lengths.slice(0, i).reduce((a, b) => a + b, 0) }));

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={segments.map((s) => `${s.label} ${total > 0 ? Math.round((s.value / total) * 100) : 0}%`).join(', ')}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-3)" strokeWidth={thickness} />
        {arcs.map((a) =>
          a.length > 0 ? (
            <circle
              key={a.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={a.color}
              strokeWidth={thickness}
              strokeDasharray={`${Math.max(0, a.length - gap)} ${circumference}`}
              strokeDashoffset={-a.offset}
              className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out"
            />
          ) : null
        )}
      </svg>
      {center && <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>}
    </div>
  );
}

export default memo(Donut);
