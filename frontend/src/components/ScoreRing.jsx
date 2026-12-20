import { getMatchStatusInfo } from "../utils/matchScore";

/**
 * Animated circular SVG match-score gauge styled dynamically by match score classification.
 */
export default function ScoreRing({
  score = 0,
  size = 120,
  strokeWidth = 9,
  label = "MATCH",
  compact = false,
}) {
  const { score: clamped, colorHex, key } = getMatchStatusInfo(score);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={`score-ring score-ring--${key} ${compact ? "score-ring--compact" : ""}`.trim()}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Match score ${clamped}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="score-ring__svg">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colorHex}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="score-ring__progress"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="score-ring__center">
        <span className="score-ring__value">{clamped}</span>
        {label ? <span className="score-ring__label">{label}</span> : null}
      </div>
    </div>
  );
}
