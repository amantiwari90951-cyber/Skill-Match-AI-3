/**
 * Surface card container with subtle border and optional hover lift.
 */
export default function Card({ interactive = false, className = "", children, ...rest }) {
  return (
    <div
      className={`ui-card ${interactive ? "ui-card--interactive" : ""} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
