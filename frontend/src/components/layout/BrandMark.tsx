/** The product mark: a heartbeat line on a graphite tile, in the single accent. */
export default function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="9" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.5" />
      <path d="M5 17h5l3-7 5 12 3-7h6" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
