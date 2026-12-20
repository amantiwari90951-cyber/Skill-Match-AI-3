import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Eye,
  Link2,
  Loader2,
  Target,
  XCircle,
} from "lucide-react";
import Button from "../../../components/Button";
import Badge from "../../../components/Badge";

/**
 * Job URL / Manual JD Tailoring sidebar tab showing job metadata, deterministic
 * keyword match evidence, gap suggestions, and reviewable resume improvements.
 */
export default function JobTailoringPanel({
  tailoredJobContext,
  keywordAnalysisReport,
  tailorPlan,
  tailorBusy,
  tailorError,
  requiresManualPaste,
  onAnalyzeJob,
  onPreviewSuggestion,
}) {
  const [jobUrl, setJobUrl] = useState(tailoredJobContext?.url || "");
  const [manualJd, setManualJd] = useState("");
  const [showManualBox, setShowManualBox] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if ((!jobUrl.trim() && !manualJd.trim()) || tailorBusy) return;
    await onAnalyzeJob?.({
      jobUrl: jobUrl.trim(),
      jobDescriptionText: manualJd.trim(),
    });
  };

  const activeJobInfo = tailorPlan?.jobInfo || tailoredJobContext;
  const kw = keywordAnalysisReport;
  const suggestions = tailorPlan?.suggestions || [];

  return (
    <div className="re-panel-stack">
      <div className="re-panel-intro">
        <div className="re-panel-intro__head">
          <Target size={16} strokeWidth={1.75} aria-hidden="true" />
          <h3>Tailor to Job Posting</h3>
        </div>
        <p>
          Paste a public job link (or paste job description text) to compare requirements against
          your real resume evidence.
        </p>
      </div>

      <form className="re-job-form" onSubmit={handleSubmit}>
        <label htmlFor="re-job-url">Public Job Posting URL</label>
        <div className="re-job-form__row">
          <div className="re-input-icon-wrap">
            <Link2 size={14} aria-hidden="true" />
            <input
              id="re-job-url"
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://company.com/careers/role"
              disabled={tailorBusy}
            />
          </div>
        </div>

        <button
          type="button"
          className="re-text-toggle"
          onClick={() => setShowManualBox((prev) => !prev)}
        >
          {showManualBox || requiresManualPaste
            ? "Hide manual job description box"
            : "Or paste job description text manually"}
        </button>

        {showManualBox || requiresManualPaste ? (
          <div className="re-manual-jd">
            <label htmlFor="re-manual-jd-input">Job Description Text (Fallback / Direct Input)</label>
            <textarea
              id="re-manual-jd-input"
              rows={5}
              value={manualJd}
              onChange={(e) => setManualJd(e.target.value)}
              placeholder="Paste the full job requirements, responsibilities, and preferred qualifications here..."
              disabled={tailorBusy}
            />
          </div>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={tailorBusy || (!jobUrl.trim() && !manualJd.trim())}
        >
          {tailorBusy ? (
            <>
              <Loader2 size={14} className="spinner-icon" aria-hidden="true" />
              Analyzing Job &amp; Matching...
            </>
          ) : (
            <>
              <Briefcase size={14} aria-hidden="true" />
              Analyze Job
            </>
          )}
        </Button>
      </form>

      {tailorError ? (
        <div className="auth-error" role="alert">
          <AlertCircle size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>{tailorError}</span>
        </div>
      ) : null}

      {activeJobInfo?.jobTitle ? (
        <div className="re-job-card">
          <div className="re-job-card__title">
            <strong>{activeJobInfo.jobTitle}</strong>
            {activeJobInfo.companyName ? <span>{activeJobInfo.companyName}</span> : null}
          </div>
          {activeJobInfo.location || activeJobInfo.requiredExperience ? (
            <p className="re-job-card__meta">
              {[activeJobInfo.location, activeJobInfo.requiredExperience].filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </div>
      ) : null}

      {suggestions.length > 0 ? (
        <div className="re-tailor-suggestions">
          <div className="re-subhead">
            <h4>Suggested Resume Refinements ({suggestions.length})</h4>
            <span>Preview before applying</span>
          </div>
          {suggestions.map((item) => (
            <div key={item.id} className="re-tailor-item">
              <div className="re-tailor-item__top">
                <Badge tone="accent">{item.sectionLabel}</Badge>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onPreviewSuggestion?.(item)}
                >
                  <Eye size={13} aria-hidden="true" />
                  Preview
                </Button>
              </div>
              <p className="re-tailor-item__rationale">{item.rationale}</p>
            </div>
          ))}
        </div>
      ) : null}

      {kw ? (
        <div className="re-kw-summary">
          <div className="re-kw-summary__score">
            <span>Deterministic Alignment</span>
            <strong>{kw.alignmentScore}%</strong>
          </div>

          <div className="re-kw-buckets">
            <div>
              <h5>
                <CheckCircle2 size={13} aria-hidden="true" />
                Demonstrated ({kw.demonstrated?.length || 0})
              </h5>
              <ul>
                {(kw.demonstrated || []).slice(0, 6).map((item, idx) => (
                  <li key={`d-${idx}`}>
                    <strong>{item.requirement}:</strong> {item.evidence}
                  </li>
                ))}
              </ul>
            </div>

            {kw.partiallyDemonstrated?.length > 0 ? (
              <div>
                <h5>
                  <AlertTriangle size={13} aria-hidden="true" />
                  Partially Demonstrated ({kw.partiallyDemonstrated.length})
                </h5>
                <ul>
                  {kw.partiallyDemonstrated.slice(0, 4).map((item, idx) => (
                    <li key={`p-${idx}`}>
                      <strong>{item.requirement}:</strong> {item.evidence}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {kw.missing?.length > 0 ? (
              <div>
                <h5>
                  <XCircle size={13} aria-hidden="true" />
                  Missing (Honest Gaps — Not Added) ({kw.missing.length})
                </h5>
                <ul>
                  {kw.missing.slice(0, 5).map((item, idx) => (
                    <li key={`m-${idx}`}>
                      <strong>{item.requirement}</strong> ({item.importance})
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          {kw.scoreDisclaimer ? <p className="re-kw-disclaimer">{kw.scoreDisclaimer}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
