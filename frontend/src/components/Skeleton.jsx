/**
 * Shimmering skeleton block for loading states without layout shift.
 */
export default function Skeleton({ width = "100%", height = 16, radius = "var(--radius-sm)", className = "" }) {
  return (
    <span
      className={`ui-skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}
