import { ArrowRight, Bookmark, ExternalLink } from "lucide-react";
import Badge from "../../../components/Badge";
import Button from "../../../components/Button";

const PROVENANCE_TONE = {
  official_resource: "accent",
  candidate_reported: "success",
  editorial_collection: "neutral",
  representative_practice: "warning",
};

const DIFFICULTY_TONE = {
  Easy: "success",
  Medium: "warning",
  Hard: "danger",
};

const PROGRESS_STATUSES = ["Not Started", "Learning", "Practiced", "Mastered"];

/**
 * Compact company interview question card with provenance badge, source link, and study status.
 */
export default function QuestionCard({
  question,
  isAuthenticated = false,
  onOpenDetail,
  onToggleBookmark,
  onChangeProgress,
}) {
  const primarySource = question.sources?.[0];
  const isBookmarked = Boolean(question.userProgress?.isBookmarked);
  const progressStatus = question.userProgress?.preparationStatus || "Not Started";

  return (
    <article className="cq-question-card">
      <div className="cq-question-card__top">
        <div className="cq-question-card__badges">
          {(question.companyNames || question.companySlugs || []).map((name) => (
            <Badge key={name} tone="neutral">
              {name}
            </Badge>
          ))}
          <Badge tone={DIFFICULTY_TONE[question.difficulty] || "neutral"}>
            {question.difficulty}
          </Badge>
          <Badge tone={PROVENANCE_TONE[question.provenanceType] || "neutral"}>
            {question.provenanceLabel}
          </Badge>
        </div>

        <button
          type="button"
          className={`cq-bookmark-btn ${isBookmarked ? "is-bookmarked" : ""}`}
          onClick={() => onToggleBookmark(question)}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? `Remove bookmark from ${question.questionTitle}` : `Bookmark ${question.questionTitle}`}
          title={isAuthenticated ? (isBookmarked ? "Bookmarked" : "Bookmark question") : "Sign in to bookmark"}
        >
          <Bookmark size={16} fill={isBookmarked ? "currentColor" : "none"} />
        </button>
      </div>

      <button
        type="button"
        className="cq-question-card__title-btn"
        onClick={() => onOpenDetail(question)}
      >
        <h3>{question.questionTitle}</h3>
      </button>

      <p className="cq-question-card__excerpt">{question.questionText}</p>

      <div className="cq-question-card__meta">
        <span>{question.interviewRound}</span>
        <span>·</span>
        <span>{question.role}</span>
        {question.hiringTrack ? (
          <>
            <span>·</span>
            <span>{question.hiringTrack}</span>
          </>
        ) : null}
      </div>

      <div className="cq-question-card__topics">
        {(question.topics || []).slice(0, 4).map((topic) => (
          <span key={topic} className="cq-topic-chip">
            {topic}
          </span>
        ))}
      </div>

      <div className="cq-question-card__footer">
        <div className="cq-question-card__source">
          {primarySource ? (
            <a
              href={primarySource.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cq-source-link"
            >
              <span>View Original Source ({primarySource.publisher})</span>
              <ExternalLink size={13} />
            </a>
          ) : (
            <span className="cq-source-link is-muted">{question.provenanceLabel}</span>
          )}
        </div>

        <div className="cq-question-card__actions">
          {isAuthenticated ? (
            <select
              className={`cq-status-select cq-status-select--${progressStatus.toLowerCase().replace(/\s+/g, "-")}`}
              value={progressStatus}
              onChange={(e) => onChangeProgress(question, e.target.value)}
              aria-label={`Study progress for ${question.questionTitle}`}
            >
              {PROGRESS_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : null}

          <Button size="sm" variant="secondary" onClick={() => onOpenDetail(question)}>
            View Answer
            <ArrowRight size={14} />
          </Button>
        </div>
      </div>
    </article>
  );
}
