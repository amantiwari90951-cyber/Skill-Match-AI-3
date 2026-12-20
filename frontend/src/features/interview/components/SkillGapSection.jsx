import Badge from "../../../components/Badge";

const SEVERITY_TONE = {
  high: "danger",
  medium: "warning",
  low: "success",
};

function getFallbackGuidance(skill, severity) {
  const levelText =
    severity === "high"
      ? "Core requirement likely probed early in technical screening."
      : severity === "low"
        ? "Supporting expectation that strengthens team-ready polish."
        : "Frequently tested in practical implementation rounds.";

  return {
    reason: levelText,
    practiceTask: `Build or review one focused example demonstrating ${skill} in context.`,
  };
}

/**
 * Displays identified skill gaps with severity badges and actionable practice prompts.
 */
export default function SkillGapSection({ skillGaps = [] }) {
  return (
    <section className="summary-card" aria-label="Skill gaps">
      <div className="summary-card__head">
        <h3>Skill Gaps</h3>
        <Badge tone="neutral">{skillGaps.length}</Badge>
      </div>

      {skillGaps.length > 0 ? (
        <ul className="gap-list">
          {skillGaps.map((gap, index) => {
            const severity = gap.severity || "medium";
            const fallback = getFallbackGuidance(gap.skill, severity);
            const reason = gap.reason || fallback.reason;
            const practiceTask = gap.practiceTask || fallback.practiceTask;

            return (
              <li key={`${gap.skill}-${index}`} className="gap-item">
                <div className="gap-item__top">
                  <span>{gap.skill}</span>
                  <Badge tone={SEVERITY_TONE[severity] || "warning"}>{severity}</Badge>
                </div>
                <p className="gap-item__detail">
                  <strong>Why it matters:</strong> {reason}
                </p>
                <p className="gap-item__detail">
                  <strong>Practice:</strong> {practiceTask}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty-state">No major skill gaps identified for this role.</p>
      )}
    </section>
  );
}
