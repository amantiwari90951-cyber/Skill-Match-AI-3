import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, Loader2, ShieldCheck, X } from "lucide-react";
import Button from "../../../components/Button";
import Badge from "../../../components/Badge";

const RESUME_STATUS_STEPS = [
  "Analyzing job description",
  "Matching candidate skills",
  "Optimizing resume content",
  "Generating resume layout",
  "Checking page count",
  "Validating PDF text extraction",
  "Preparing final resume",
];

function toneForAtsStatus(status) {
  if (status === "Passed") return "success";
  if (status === "Warning") return "warning";
  if (status === "Failed") return "danger";
  return "neutral";
}

/**
 * Modal displaying the structured ATS resume preview, real backend validation checks,
 * model switcher, and 1-page PDF download.
 */
export default function ResumePreviewModal({
  open,
  onClose,
  previewData,
  previewLoading,
  previewError,
  pdfLoading,
  onRetry,
  onDownloadPdf,
}) {
  const [statusStep, setStatusStep] = useState(0);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!previewLoading && !pdfLoading) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setStatusStep((prev) => (prev < RESUME_STATUS_STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => window.clearInterval(timer);
  }, [previewLoading, pdfLoading]);

  if (!open) return null;

  const resume = previewData?.tailoredResume;
  const ats = previewData?.atsValidation;
  const checksSummary = ats?.checksSummary || null;
  const modelMeta = previewData?.model;
  const candidate = resume?.candidate || {};
  const contactItems = [
    candidate.location,
    candidate.phone,
    candidate.email,
    candidate.linkedin,
    candidate.github,
    candidate.portfolio,
  ].filter(Boolean);

  const hiddenSections = new Set(resume?.sectionLayout?.hiddenSections || []);
  const sectionTitles = resume?.sectionTitles || {};

  const visibleExperience = (resume?.experience || []).filter((e) => !e?.hidden);
  const visibleProjects = (resume?.projects || []).filter((p) => !p?.hidden);
  const visibleSkills = (resume?.skills || []).filter((s) => !s?.hidden);
  const visibleEducation = (resume?.education || []).filter((ed) => !ed?.hidden);

  const experienceBlock = !hiddenSections.has("experience") && visibleExperience.length > 0 && (
    <section className="ats-sheet__section">
      <h4>{(sectionTitles.experience || "WORK EXPERIENCE").toUpperCase()}</h4>
      {visibleExperience.map((exp, idx) => (
        <div key={`${exp.company}-${idx}`} className="ats-sheet__entry">
          <div className="ats-sheet__entry-head">
            <strong>
              {exp.title} &mdash; {exp.company}
            </strong>
            <span>
              {[exp.location, [exp.startDate, exp.endDate].filter(Boolean).join(" - ")]
                .filter(Boolean)
                .join(" | ")}
            </span>
          </div>
          <ul>
            {(exp.bullets || []).map((b, bIdx) => (
              <li key={bIdx}>{b}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );

  const projectsBlock = !hiddenSections.has("projects") && visibleProjects.length > 0 && (
    <section className="ats-sheet__section">
      <h4>{(sectionTitles.projects || "PROJECTS").toUpperCase()}</h4>
      {visibleProjects.map((proj, idx) => (
        <div key={`${proj.name}-${idx}`} className="ats-sheet__entry">
          <div className="ats-sheet__entry-head">
            <strong>{proj.name}</strong>
            {proj.url ? <span>{proj.url}</span> : null}
          </div>
          {proj.technologies?.length > 0 ? (
            <p className="ats-sheet__tech">
              <strong>Technologies:</strong> {proj.technologies.join(", ")}
            </p>
          ) : null}
          <ul>
            {(proj.bullets || []).map((b, bIdx) => (
              <li key={bIdx}>{b}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );

  const isBusy = previewLoading || pdfLoading;
  const checkRows = checksSummary
    ? [
        checksSummary.onePagePdf,
        checksSummary.a4Format,
        checksSummary.textExtraction,
        checksSummary.contactInfo,
        checksSummary.atsStructure,
        checksSummary.keywordPreservation,
      ].filter(Boolean)
    : [];

  return (
    <div
      className="resume-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="resume-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-preview-title"
      >
        <div className="resume-modal__header">
          <div className="resume-modal__title-wrap">
            <h2 id="resume-preview-title">Tailored 1-Page ATS Resume</h2>
            {modelMeta?.displayName ? <Badge tone="neutral">{modelMeta.displayName}</Badge> : null}
            {ats?.overallStatus ? (
              <Badge tone={toneForAtsStatus(ats.overallStatus)}>
                <CheckCircle2 size={12} strokeWidth={1.75} aria-hidden="true" />
                {ats.overallStatus} ({ats.pageCount || 1} Page A4)
              </Badge>
            ) : null}
          </div>

          <div className="resume-modal__controls">
            <button
              type="button"
              className="resume-modal__close"
              aria-label="Close resume preview"
              onClick={onClose}
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="resume-modal__body">
          {isBusy ? (
            <div className="resume-modal__status" role="status" aria-live="polite">
              <Loader2 size={24} strokeWidth={1.75} className="spinner-icon" aria-hidden="true" />
              <div>
                <strong>{RESUME_STATUS_STEPS[statusStep]}...</strong>
                <p>Generating job-aligned content and validating single-page A4 ATS compatibility.</p>
              </div>
            </div>
          ) : null}

          {previewError ? (
            <div className="auth-error" role="alert" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                {previewError}
              </span>
              {onRetry ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setStatusStep(0);
                    onRetry();
                  }}
                >
                  Retry
                </Button>
              ) : null}
            </div>
          ) : null}

          {!previewLoading && resume ? (
            <>
              <div className="resume-ats-strip">
                <div className="resume-ats-strip__head">
                  <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    Resume Validation Status:{" "}
                    <strong>{ats?.overallStatus || (ats?.passed ? "Passed" : "Pending")}</strong>
                  </span>
                </div>

                {checkRows.length > 0 ? (
                  <div className="resume-ats-checks-grid">
                    {checkRows.map((row) => (
                      <div key={row.label} className="resume-ats-check-item" title={row.detail}>
                        <span className="resume-ats-check-item__label">{row.label}</span>
                        <Badge tone={toneForAtsStatus(row.status)}>{row.status}</Badge>
                      </div>
                    ))}
                  </div>
                ) : null}

                {resume.keywordAnalysis ? (
                  <div className="resume-ats-strip__chips">
                    {(resume.keywordAnalysis.matchedKeywords || []).slice(0, 6).map((kw) => (
                      <span key={`m-${kw}`} className="skill-chip skill-chip--matched">
                        {kw}
                      </span>
                    ))}
                    {(resume.keywordAnalysis.missingKeywords || []).slice(0, 4).map((kw) => (
                      <span key={`g-${kw}`} className="skill-chip skill-chip--gap">
                        Missing: {kw}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="ats-sheet" aria-label="Resume document preview">
                <header className="ats-sheet__header">
                  <h3>{candidate.fullName}</h3>
                  <p className="ats-sheet__headline">{candidate.headline}</p>
                  {contactItems.length > 0 ? (
                    <p className="ats-sheet__contact">{contactItems.join(" | ")}</p>
                  ) : null}
                </header>

                {!hiddenSections.has("summary") && resume.professionalSummary ? (
                  <section className="ats-sheet__section">
                    <h4>{(sectionTitles.summary || "PROFESSIONAL SUMMARY").toUpperCase()}</h4>
                    <p>{resume.professionalSummary}</p>
                  </section>
                ) : null}

                {!hiddenSections.has("skills") && visibleSkills.length > 0 ? (
                  <section className="ats-sheet__section">
                    <h4>{(sectionTitles.skills || "TECHNICAL SKILLS").toUpperCase()}</h4>
                    <div className="ats-sheet__skills">
                      {visibleSkills.map((group) => (
                        <div key={group.category}>
                          <strong>{group.category}:</strong> {(group.items || []).join(", ")}
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}

                {resume.sectionOrder === "experience_first" ? (
                  <>
                    {experienceBlock}
                    {projectsBlock}
                  </>
                ) : (
                  <>
                    {projectsBlock}
                    {experienceBlock}
                  </>
                )}

                {!hiddenSections.has("education") && visibleEducation.length > 0 ? (
                  <section className="ats-sheet__section">
                    <h4>{(sectionTitles.education || "EDUCATION").toUpperCase()}</h4>
                    {visibleEducation.map((edu, idx) => (
                      <div key={`${edu.institution}-${idx}`} className="ats-sheet__entry">
                        <div className="ats-sheet__entry-head">
                          <strong>
                            {edu.degree} &mdash; {edu.institution}
                          </strong>
                          <span>
                            {[edu.graduationYear, edu.cgpa ? `CGPA/GPA: ${edu.cgpa}` : null]
                              .filter(Boolean)
                              .join(" | ")}
                          </span>
                        </div>
                        {edu.coursework?.length > 0 ? (
                          <p className="ats-sheet__tech">
                            <strong>Relevant Coursework:</strong> {edu.coursework.join(", ")}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </section>
                ) : null}

                {!hiddenSections.has("certifications") && (resume.certifications || []).length > 0 ? (
                  <section className="ats-sheet__section">
                    <h4>{(sectionTitles.certifications || "CERTIFICATIONS").toUpperCase()}</h4>
                    <ul>
                      {resume.certifications.map((cert, idx) => (
                        <li key={idx}>{cert}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>
            </>
          ) : null}
        </div>

        <div className="resume-modal__footer">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            disabled={isBusy || !resume}
            onClick={() => {
              setStatusStep(0);
              onDownloadPdf?.();
            }}
          >
            {pdfLoading ? (
              <Loader2 size={16} strokeWidth={1.75} className="spinner-icon" aria-hidden="true" />
            ) : (
              <Download size={16} strokeWidth={1.75} aria-hidden="true" />
            )}
            {pdfLoading ? `${RESUME_STATUS_STEPS[statusStep]}...` : "Download 1-Page PDF"}
          </Button>
        </div>
      </div>
    </div>
  );
}
