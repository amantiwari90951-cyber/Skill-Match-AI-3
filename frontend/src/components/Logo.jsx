import { Brain } from "lucide-react";
import { Link } from "react-router";

/**
 * Brand mark combining a pink-gradient Brain icon tile and tricolor wordmark.
 */
export default function Logo({ to = "/", size = "md" }) {
  return (
    <Link to={to} className={`brand-logo brand-logo--${size}`} aria-label="Skill Match AI home">
      <span className="brand-logo__mark" aria-hidden="true">
        <Brain size={size === "sm" ? 18 : 20} strokeWidth={1.75} />
      </span>
      <span className="brand-logo__text">
        <span>Skill</span>
        <span className="brand-logo__accent">Match</span>
        <span>AI</span>
      </span>
    </Link>
  );
}
