/** The eight-ray star from the landing page. */
export function BrandStar({ size = 28, className }) {
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" className={className} aria-hidden="true">
      {[0, 45, 90, 135].map((angle) => (
        <rect key={angle} x="-7.5" y="-50" width="15" height="100" rx="2" fill="currentColor" transform={`rotate(${angle})`} />
      ))}
    </svg>
  );
}

export function BrandMark({ compact = false }) {
  return (
    <span className="brand">
      <BrandStar />
      {!compact && <span>Promotium</span>}
    </span>
  );
}
