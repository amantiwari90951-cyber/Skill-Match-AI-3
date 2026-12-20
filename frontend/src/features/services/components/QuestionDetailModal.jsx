import { useEffect, useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  X,
} from "lucide-react";
import Badge from "../../../components/Badge";

const PROVENANCE_TONE = {
  official_resource: "accent",
  candidate_reported: "success",
  editorial_collection: "neutral",
  representative_practice: "warning",
};

const LANGUAGE_LABELS = {
  cpp: "C++",
  java: "Java",
  python: "Python",
  javascript: "JavaScript",
};

const PROGRESS_STATUSES = ["Not Started", "Learning", "Practiced", "Mastered"];

function formatDateDisplay(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
}

/**
 * Full study view modal for a company-specific interview question with solutions,
 * verified source attribution, progress tracking, and Skill Match AI study assistant.
 */
export default function QuestionDetailModal({
  question,
  isAuthenticated = false,
  onClose,
  onToggleBookmark,
  onChangeProgress,
  onToast,
}) {
  const availableLanguages = Object.entries(question.programmingSolutions || {})
    .filter(([, code]) => Boolean(code && String(code).trim()))
    .map(([lang]) => lang);

  const [selectedLang, setSelectedLang] = useState(availableLanguages[0] || "javascript");
  const [copiedKey, setCopiedKey] = useState("");
  const [customStarText, setCustomStarText] = useState(
    question.answerFramework?.customizableSample || ""
  );

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(""), 1600);
    } catch {
      onToast?.({ title: "Copy unavailable", message: "Clipboard permission was denied.", tone: "info" });
    }
  };

  const isBookmarked = Boolean(question.userProgress?.isBookmarked);
  const progressStatus = question.userProgress?.preparationStatus || "Not Started";
  const currentCode = question.programmingSolutions?.[selectedLang] || "";

  return (
    <div
      className="cq-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="cq-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cq-detail-title"
      >
        {/* 1. Header & Metadata */}
        <header className="cq-modal__header">
          <div className="cq-modal__header-main">
            <div className="cq-question-card__badges">
              {(question.companyNames || []).map((name) => (
                <Badge key={name} tone="neutral">
                  {name}
                </Badge>
              ))}
              <Badge tone={PROVENANCE_TONE[question.provenanceType] || "neutral"}>
                {question.provenanceLabel}
              </Badge>
              <Badge tone="neutral">{question.interviewRound}</Badge>
              <Badge tone="neutral">{question.difficulty}</Badge>
            </div>

            <h2 id="cq-detail-title">{question.questionTitle}</h2>

            <p className="cq-modal__submeta">
              Role: <strong>{question.role}</strong>
              {question.hiringTrack ? ` · Track: ${question.hiringTrack}` : ""}
              {` · Level: ${question.experienceLevel}`}
            </p>
          </div>

          <div className="cq-modal__header-actions">
            <button
              type="button"
              className={`cq-bookmark-btn ${isBookmarked ? "is-bookmarked" : ""}`}
              onClick={() => onToggleBookmark(question)}
              aria-label={isBookmarked ? "Remove bookmark" : "Bookmark question"}
            >
              <Bookmark size={17} fill={isBookmarked ? "currentColor" : "none"} />
            </button>

            {isAuthenticated ? (
              <select
                className="cq-status-select"
                value={progressStatus}
                onChange={(e) => onChangeProgress(question, e.target.value)}
                aria-label="Update study status"
              >
                {PROGRESS_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            ) : null}

            <button
              type="button"
              className="cq-close-btn"
              onClick={onClose}
              aria-label="Close question detail"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="cq-modal__body">
          {/* 2. Question Statement */}
          <section className="cq-section">
            <div className="cq-section__label">Question</div>
            <p className="cq-question-full">{question.questionText}</p>
            <div className="cq-question-card__topics">
              {(question.topics || []).map((t) => (
                <span key={t} className="cq-topic-chip">
                  {t}
                </span>
              ))}
            </div>
          </section>

          {/* 3. Quick Answer Summary */}
          <section className="cq-section cq-highlight-box">
            <div className="cq-section__label">
              Quick Answer Summary · <span className="cq-origin-tag">{question.answerOrigin}</span>
            </div>
            <p>{question.shortAnswer}</p>
          </section>

          {/* 4. Detailed Explanation */}
          <section className="cq-section">
            <div className="cq-section__label">Detailed Educational Explanation</div>
            <p className="cq-explanation-text">{question.detailedExplanation}</p>
          </section>

          {/* 5. Approach & Dry Run */}
          {(question.solutionApproach?.length > 0 || question.example) ? (
            <section className="cq-section cq-two-col">
              {question.solutionApproach?.length > 0 ? (
                <div className="cq-subcard">
                  <div className="cq-section__label">Step-by-Step Approach</div>
                  <ol className="cq-step-list">
                    {question.solutionApproach.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              ) : null}

              {question.example ? (
                <div className="cq-subcard">
                  <div className="cq-section__label">Dry Run & Concrete Example</div>
                  <pre className="cq-example-pre">{question.example}</pre>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* 6A. Multi-Language Code Solutions */}
          {availableLanguages.length > 0 ? (
            <section className="cq-section">
              <div className="cq-code-header">
                <div className="cq-section__label">Reference Implementation</div>
                <div className="cq-lang-tabs" role="tablist" aria-label="Code language">
                  {availableLanguages.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      role="tab"
                      aria-selected={selectedLang === lang}
                      className={`cq-lang-tab ${selectedLang === lang ? "is-active" : ""}`}
                      onClick={() => setSelectedLang(lang)}
                    >
                      {LANGUAGE_LABELS[lang] || lang}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="cq-copy-btn"
                    onClick={() => handleCopy(currentCode, "code")}
                  >
                    {copiedKey === "code" ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === "code" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
              <pre className="cq-code-block">
                <code>{currentCode}</code>
              </pre>
            </section>
          ) : null}

          {/* 6B. SQL Query Snippet */}
          {question.sqlSnippet ? (
            <section className="cq-section">
              <div className="cq-code-header">
                <div className="cq-section__label">SQL Solution</div>
                <button
                  type="button"
                  className="cq-copy-btn"
                  onClick={() => handleCopy(question.sqlSnippet, "sql")}
                >
                  {copiedKey === "sql" ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === "sql" ? "Copied" : "Copy SQL"}
                </button>
              </div>
              <pre className="cq-code-block">
                <code>{question.sqlSnippet}</code>
              </pre>
            </section>
          ) : null}

          {/* 6C. Behavioral STAR Answer Framework */}
          {question.answerFramework && (question.answerFramework.situation || question.answerFramework.customizableSample) ? (
            <section className="cq-section">
              <div className="cq-section__label">STAR Answer Structure & Personal Scratchpad</div>
              <div className="cq-star-grid">
                {[
                  ["Situation", question.answerFramework.situation],
                  ["Task", question.answerFramework.task],
                  ["Action", question.answerFramework.action],
                  ["Result", question.answerFramework.result],
                ].map(([label, val]) =>
                  val ? (
                    <div key={label} className="cq-star-card">
                      <strong>{label}</strong>
                      <p>{val}</p>
                    </div>
                  ) : null
                )}
              </div>
              {question.answerFramework.customizableSample ? (
                <div className="cq-star-draft">
                  <label htmlFor="cq-star-textarea">Customize your story before the interview</label>
                  <textarea
                    id="cq-star-textarea"
                    rows={3}
                    value={customStarText}
                    onChange={(e) => setCustomStarText(e.target.value)}
                  />
                </div>
              ) : null}
            </section>
          ) : null}

          {/* 7. Complexity & Edge Cases */}
          {(question.timeComplexity || question.spaceComplexity || question.edgeCases?.length > 0) ? (
            <section className="cq-section cq-two-col">
              {(question.timeComplexity || question.spaceComplexity) ? (
                <div className="cq-subcard">
                  <div className="cq-section__label">Complexity Analysis</div>
                  {question.timeComplexity ? (
                    <p className="cq-complexity-row">
                      <strong>Time:</strong> {question.timeComplexity}
                    </p>
                  ) : null}
                  {question.spaceComplexity ? (
                    <p className="cq-complexity-row">
                      <strong>Space:</strong> {question.spaceComplexity}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {question.edgeCases?.length > 0 ? (
                <div className="cq-subcard">
                  <div className="cq-section__label">Key Edge Cases to Mention</div>
                  <ul className="cq-bullet-list">
                    {question.edgeCases.map((edge, idx) => (
                      <li key={idx}>{edge}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* 8. Interviewer Follow-up Questions */}
          {question.followUpQuestions?.length > 0 ? (
            <section className="cq-section">
              <div className="cq-section__label">Common Follow-Up Questions</div>
              <ul className="cq-bullet-list">
                {question.followUpQuestions.map((fu, idx) => (
                  <li key={idx}>{fu}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* 9. Mandatory Source Attribution Card */}
          <section className="cq-section cq-source-card" aria-label="Source Information">
            <div className="cq-source-card__header">
              <div className="cq-section__label">
                <ShieldCheck size={15} />
                Source Information & Provenance
              </div>
              <Badge tone={PROVENANCE_TONE[question.provenanceType] || "neutral"}>
                {question.provenanceLabel}
              </Badge>
            </div>

            {(question.sources || []).map((src) => (
              <div key={src._id || src.sourceUrl} className="cq-source-item">
                <div className="cq-source-item__meta">
                  <h4>{src.sourceTitle}</h4>
                  <p>
                    Publisher: <strong>{src.publisher}</strong> ({src.domain})
                    {src.publicationDate ? ` · Published: ${src.publicationDate}` : ""}
                    {src.interviewDate ? ` · Reported Interview Date: ${src.interviewDate}` : ""}
                    {src.lastVerifiedAt ? ` · Last Verified: ${formatDateDisplay(src.lastVerifiedAt)}` : ""}
                  </p>
                  <p className="cq-source-item__note">
                    {src.sourceCredibility} · Educational answer prepared for Skill Match AI (not claimed as an official company-issued answer key).
                  </p>
                </div>

                <a
                  href={src.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cq-source-cta"
                >
                  View Original Source
                  <ExternalLink size={15} />
                </a>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
