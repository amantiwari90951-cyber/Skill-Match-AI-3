import { Link } from "react-router";

/**
 * Unified button supporting primary, secondary, and ghost variants as <button> or <Link>.
 */
export default function Button({
  variant = "primary",
  size = "md",
  block = false,
  to,
  href,
  className = "",
  children,
  ...rest
}) {
  const classes = [
    "button",
    `button--${variant}`,
    size !== "md" ? `button--${size}` : "",
    block ? "button--block" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <button type={rest.type || "button"} className={classes} {...rest}>
      {children}
    </button>
  );
}
