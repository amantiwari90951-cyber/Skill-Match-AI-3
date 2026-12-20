import Badge from "../../../components/Badge";
import { normalizeMatchScore } from "../../../utils/matchScore";

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function buildEstimatedBreakdown(matchScore = 0, skillGaps = []) {
  const highCount = skillGaps.filter((g) => g.severity === "high").length;
  const mediumCount = skillGaps.filter((g) => g.severity === "medium").length;
  const penalty = highCount * 6 + mediumCount * 3;
  const { score: base } = normalizeMatchScore(matchScore);

  return [
    { label: "Skills Alignment", value: clampScore(base - penalty * 0.4 + 4) },
    { label: "Experience Fit", value: clampScore(base + 3) },
    { label: "Technical Depth", value: clampScore(base - penalty * 0.25) },
    { label: "Role Keywords", value: clampScore(base - 2) },
    { label: "Resume Readiness", value: clampScore(base + 6) },
  ];
}

/**
 * Displays real or clearly labeled estimated category sub-scores derived from the report.
 */
export default function ScoreBreakdown({ matchScore = 0, skillGaps = [], scoreBreakdown = null }) {
  const isEstimated = !Array.isArray(scoreBreakdown) || scoreBreakdown.length === 0;
  const rows = isEstimated ? buildEstimatedBreakdown(matchScore, skillGaps) : scoreBreakdown;

  return (
    <section className="summary-card" aria-label="Score breakdown">
      <div className="summary-card__head">
        <h3>Score Breakdown</h3>
        {isEstimated ? <Badge tone="neutral">Estimated</Badge> : null}
      </div>

      <div className="breakdown-list">
        {rows.map((item) => (
          <div key={item.label} className="breakdown-item">
            <div className="breakdown-item__label">
              <span>{item.label}</span>
              <strong>{item.value}%</strong>
            </div>
            <div className="breakdown-item__bar">
              <div className="breakdown-item__fill" style={{ width: `${item.value}%` }} />
            </div>
          </div>
        ))}
      </div>

      {isEstimated ? (
        <p className="gap-item__detail">
          Estimated client-side from your overall match score and gap severities.
        </p>
      ) : null}
    </section>
  );
}
