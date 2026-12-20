import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  RefreshCw,
  Target,
  XCircle,
} from "lucide-react";
import Badge from "../../../components/Badge";
import Button from "../../../components/Button";

function toneForStatus(status) {
  if (status === "demonstrated") return "success";
  if (status === "partially_demonstrated") return "warning";
  return "danger";
}

function toneForImportance(importance) {
  if (importance === "critical") return "danger";
  if (importance === "important") return "accent";
  return "neutral";
}

function labelForImportance(importance) {
  if (importance === "critical") return "Critical";
  if (importance === "important") return "Important";
  if (importance === "preferred") return "Preferred";
  return "Responsibility";
}

function ExpandableGroup({ id, title, count, tone = "neutral", defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="kw-accordion">
      <button
        type="button"
        className="kw-accordion__trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((prev) => !prev)}
      >
        <div className="kw-accordion__title-group">
          <span>{title}</span>
          <Badge tone={tone}>{count}</Badge>
        </div>
        <ChevronDown
          size={17}
          strokeWidth={1.75}
          aria-hidden="true"
          className={`kw-accordion__chevron ${open ? "is-open" : ""}`}
        />
      </button>
      {open ? (
        <div id={id} className="kw-accordion__panel">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Displays deterministic job-specific keyword alignment, demonstrated evidence,
 * partially demonstrated exposure, missing critical/preferred requirements, and honest gap suggestions.
 */
export default function KeywordAnalysisSection({
  analysis,
  isDemo = false,
  keywordLoading = false,
  keywordError = "",
  onAnalyzeKeywords,
}) {
  if (!analysis) {
    return (
      <section className="keyword-dashboard" aria-labelledby="keyword-analysis-heading">
        <div className="keyword-dashboard__header">
          <div className="keyword-dashboard__title">
            <Target size={20} strokeWidth={1.75} aria-hidden="true" />
            <div>
              <h2 id="keyword-analysis-heading">Job Match &amp; Keyword Analysis</h2>
              <p>
                Evaluate critical and preferred job requirements directly against evidence in your
                uploaded resume.
              </p>
            </div>
          </div>

          {!isDemo && onAnalyzeKeywords ? (
            <Button
              variant="primary"
              size="sm"
              disabled={keywordLoading}
              onClick={onAnalyzeKeywords}
            >
              {keywordLoading ? (
                <>
                  <Loader2 size={15} strokeWidth={1.75} className="spinner-icon" aria-hidden="true" />
                  Analyzing keywords...
                </>
              ) : (
                <>
                  <Target size={15} strokeWidth={1.75} aria-hidden="true" />
                  Run Keyword Analysis
                </>
              )}
            </Button>
          ) : null}
        </div>

        {keywordError ? (
          <div className="auth-error" role="alert">
            <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{keywordError}</span>
          </div>
        ) : null}
      </section>
    );
  }

  const demonstrated = analysis.demonstrated || [];
  const partiallyDemonstrated = analysis.partiallyDemonstrated || [];
  const missing = analysis.missing || [];
  const criticalReqs = analysis.criticalRequirements || [];
  const preferredReqs = analysis.preferredRequirements || [];
  const alignmentScore = analysis.alignmentScore ?? 0;

  return (
    <section className="keyword-dashboard" aria-labelledby="keyword-analysis-heading">
      <div className="keyword-dashboard__header">
        <div className="keyword-dashboard__title">
          <Target size={20} strokeWidth={1.75} aria-hidden="true" />
          <div>
            <h2 id="keyword-analysis-heading">Job Match &amp; Keyword Analysis</h2>
            <p>
              Deterministic evidence-based alignment score across critical, preferred, and
              role-specific requirements.
            </p>
          </div>
        </div>

        <div className="keyword-dashboard__score-wrap">
          <div className="keyword-score-pill">
            <span>Alignment Score</span>
            <strong>{alignmentScore}%</strong>
          </div>
          {!isDemo && onAnalyzeKeywords ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={keywordLoading}
              onClick={onAnalyzeKeywords}
            >
              {keywordLoading ? (
                <Loader2 size={14} strokeWidth={1.75} className="spinner-icon" aria-hidden="true" />
              ) : (
                <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
              )}
              {keywordLoading ? "Refreshing..." : "Refresh"}
            </Button>
          ) : null}
        </div>
      </div>

      {keywordError ? (
        <div className="auth-error" role="alert">
          <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>{keywordError}</span>
        </div>
      ) : null}

      <div className="keyword-progress-track" aria-hidden="true">
        <div className="keyword-progress-fill" style={{ width: `${alignmentScore}%` }} />
      </div>

      <div className="keyword-stat-grid">
        <div className="keyword-stat-card keyword-stat-card--success">
          <span className="keyword-stat-card__label">
            <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
            Demonstrated
          </span>
          <strong>{demonstrated.length}</strong>
        </div>

        <div className="keyword-stat-card keyword-stat-card--warning">
          <span className="keyword-stat-card__label">
            <AlertTriangle size={15} strokeWidth={1.75} aria-hidden="true" />
            Partially Demonstrated
          </span>
          <strong>{partiallyDemonstrated.length}</strong>
        </div>

        <div className="keyword-stat-card keyword-stat-card--danger">
          <span className="keyword-stat-card__label">
            <XCircle size={15} strokeWidth={1.75} aria-hidden="true" />
            Missing Requirements
          </span>
          <strong>{missing.length}</strong>
        </div>
      </div>

      <div className="keyword-groups">
        <ExpandableGroup
          id="kw-panel-demonstrated"
          title="Demonstrated Skills & Resume Evidence"
          count={demonstrated.length}
          tone="success"
          defaultOpen
        >
          {demonstrated.length === 0 ? (
            <p className="kw-empty">No directly demonstrated requirements verified yet.</p>
          ) : (
            <div className="kw-evidence-list">
              {demonstrated.map((item, idx) => (
                <div key={`${item.requirement}-${idx}`} className="kw-evidence-item">
                  <div className="kw-evidence-item__head">
                    <strong>{item.requirement}</strong>
                    <Badge tone={toneForImportance(item.importance)}>
                      {labelForImportance(item.importance)}
                    </Badge>
                  </div>
                  <p>{item.evidence}</p>
                </div>
              ))}
            </div>
          )}
        </ExpandableGroup>

        <ExpandableGroup
          id="kw-panel-partial"
          title="Partially Demonstrated Skills"
          count={partiallyDemonstrated.length}
          tone="warning"
          defaultOpen={partiallyDemonstrated.length > 0}
        >
          {partiallyDemonstrated.length === 0 ? (
            <p className="kw-empty">No partially demonstrated requirements identified.</p>
          ) : (
            <div className="kw-evidence-list">
              {partiallyDemonstrated.map((item, idx) => (
                <div key={`${item.requirement}-${idx}`} className="kw-evidence-item">
                  <div className="kw-evidence-item__head">
                    <strong>{item.requirement}</strong>
                    <Badge tone={toneForImportance(item.importance)}>
                      {labelForImportance(item.importance)}
                    </Badge>
                  </div>
                  <p>{item.evidence}</p>
                  {item.explanation || item.gapSuggestion ? (
                    <p className="kw-evidence-item__tip">
                      {item.explanation || item.gapSuggestion}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </ExpandableGroup>

        <ExpandableGroup
          id="kw-panel-missing"
          title="Missing Skills & Gap-Closing Suggestions"
          count={missing.length}
          tone="danger"
          defaultOpen={missing.length > 0}
        >
          {missing.length === 0 ? (
            <p className="kw-empty">No critical or preferred skill gaps detected.</p>
          ) : (
            <div className="kw-evidence-list">
              {missing.map((item, idx) => (
                <div key={`${item.requirement}-${idx}`} className="kw-evidence-item">
                  <div className="kw-evidence-item__head">
                    <strong>{item.requirement}</strong>
                    <Badge tone={toneForImportance(item.importance)}>
                      {labelForImportance(item.importance)}
                    </Badge>
                  </div>
                  {item.gapSuggestion ? (
                    <p className="kw-evidence-item__tip">
                      How to build it: {item.gapSuggestion}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </ExpandableGroup>

        <ExpandableGroup
          id="kw-panel-requirements"
          title="Critical vs. Preferred Job Requirements"
          count={criticalReqs.length + preferredReqs.length}
          tone="neutral"
        >
          <div className="kw-req-split">
            <div>
              <h4>Critical Requirements ({criticalReqs.length})</h4>
              <div className="kw-chip-row">
                {criticalReqs.length === 0 ? (
                  <span className="kw-empty">None specified</span>
                ) : (
                  criticalReqs.map((r, i) => (
                    <Badge key={`c-${r.requirement}-${i}`} tone={toneForStatus(r.status)}>
                      {r.requirement}
                    </Badge>
                  ))
                )}
              </div>
            </div>
            <div>
              <h4>Preferred Requirements ({preferredReqs.length})</h4>
              <div className="kw-chip-row">
                {preferredReqs.length === 0 ? (
                  <span className="kw-empty">None listed</span>
                ) : (
                  preferredReqs.map((r, i) => (
                    <Badge key={`p-${r.requirement}-${i}`} tone={toneForStatus(r.status)}>
                      {r.requirement}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </div>
        </ExpandableGroup>
      </div>

      <p className="keyword-dashboard__disclaimer">
        <Info size={14} strokeWidth={1.75} aria-hidden="true" />
        <span>
          {analysis.scoreDisclaimer ||
            "Internal job-description alignment score based strictly on demonstrated resume evidence. Not an official employer ATS score or guarantee of shortlisting."}
        </span>
      </p>
    </section>
  );
}
