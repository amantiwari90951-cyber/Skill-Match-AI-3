import { useState } from "react";

/**
 * Renders a model brand logo inside a balanced container, with a text-badge fallback on error.
 */
export default function ModelLogo({ model, variant = "row" }) {
  const [failedSrc, setFailedSrc] = useState("");
  const src = model?.logo || "";
  const showFallback = !src || failedSrc === src;
  const fallbackLabel =
    model?.shortLabel || (model?.name || "?").trim().charAt(0).toUpperCase() || "?";
  const tone = model?.tileTone === "dark" ? "dark" : "light";

  if (showFallback) {
    return (
      <span
        className={`model-logo-fallback model-logo-fallback--${variant}`}
        aria-hidden={variant === "row" ? "true" : undefined}
      >
        {fallbackLabel}
      </span>
    );
  }

  return (
    <span className={`model-logo-tile model-logo-tile--${variant} model-logo-tile--${tone}`}>
      <img
        src={src}
        alt={variant === "trigger" ? `${model?.name || "AI model"} logo` : ""}
        loading="eager"
        decoding="async"
        className="model-logo-img"
        onError={() => setFailedSrc(src)}
      />
    </span>
  );
}
