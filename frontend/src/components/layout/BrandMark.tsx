/** Geometric precision telemetry emblem. */
export default function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8.5"
        fill="var(--surface-2)"
        stroke="color-mix(in srgb, var(--accent) 42%, var(--line-strong))"
        strokeWidth="1.25"
      />
      <path
        d="M5.5 17.5h4.2l2.8-7.5 4.4 12.2 3.1-7.2 2.4 2.5h4.1"
        stroke="var(--accent)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="26.5" cy="17.5" r="1.4" fill="var(--accent)" />
    </svg>
  );
}
