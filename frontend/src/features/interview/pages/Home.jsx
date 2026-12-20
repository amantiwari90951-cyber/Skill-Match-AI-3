import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Edit3,
  FileText,
  Info,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  UploadCloud,
  User,
  Wand2,
  X,
} from "lucide-react";
import { useNavigate } from "react-router";
import "../style/home.scss";
import { useInterview } from "../hooks/useInterview.js";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import Badge from "../../../components/Badge";
import Button from "../../../components/Button";
import ScoreRing from "../../../components/ScoreRing";
import Skeleton from "../../../components/Skeleton";
import EmptyState from "../../../components/EmptyState";
import { useToast } from "../../../hooks/useToast";
import ModelSelector from "../components/ModelSelector";
import { DEFAULT_AI_MODEL_ID } from "../config/aiModels";
import { getMatchStatusInfo } from "../../../utils/matchScore";

const AI_PROGRESS_STEPS = [
  "Reading resume",
  "Matching skills",
  "Building questions",
  "Planning your week",
];

const SAMPLE_JOB_DESCRIPTION = `Associate Full-Stack Software Engineer
We are hiring an Associate Software Engineer to build responsive React web interfaces and scalable Node.js / Express REST APIs backed by MongoDB or PostgreSQL.
Required: JavaScript (ES6+), React Hooks, Node.js, Express.js, Git, RESTful API design, clean error handling.
Preferred: TypeScript, Docker basics, automated testing (Vitest/Jest), CI/CD pipelines.`;

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Authenticated generator workspace and recent interview report dashboard.
 */
export default function Home({ onModelChange }) {
  const { loading, error, generateReport, getReports, reports } = useInterview();
  const { showToast } = useToast();
  const [jobDescription, setJobDescription] = useState("");
  const [selfDescription, setSelfDescription] = useState("");
  const [selectedResume, setSelectedResume] = useState(null);
  const [selectedModel, setSelectedModel] = useState(DEFAULT_AI_MODEL_ID);
  const [isDragActive, setIsDragActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [progressStep, setProgressStep] = useState(0);
  const resumeInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSubmitting) {
      return;
    }

    const interval = window.setInterval(() => {
      setProgressStep((prev) => (prev < AI_PROGRESS_STEPS.length - 1 ? prev + 1 : prev));
    }, 3500);

    return () => window.clearInterval(interval);
  }, [isSubmitting]);

  const isValidResumeFile = (file) => {
    if (!file) return false;
    const allowedMimeTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const fileName = (file.name || "").toLowerCase();
    const hasAllowedExtension = fileName.endsWith(".pdf") || fileName.endsWith(".docx");
    const isAllowedMimeType = allowedMimeTypes.includes(file.type);
    return (isAllowedMimeType || hasAllowedExtension) && file.size <= 5 * 1024 * 1024;
  };

  const clearResumeFile = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    setSelectedResume(null);
    if (resumeInputRef.current) {
      resumeInputRef.current.value = "";
    }
  };

  const handleResumeFile = (file) => {
    if (!file) return;
    setFormError("");

    if (!isValidResumeFile(file)) {
      clearResumeFile();
      const message = "Please upload a PDF or DOCX resume under 5 MB.";
      setFormError(message);
      showToast({ tone: "error", title: "Invalid resume file", message });
      return;
    }

    setSelectedResume(file);
  };

  const handleModelChange = (modelId) => {
    setSelectedModel(modelId);
    onModelChange?.(modelId);
  };

  const handleGenerateReport = async () => {
    if (isSubmitting) return;
    setFormError("");

    const resumeFile = resumeInputRef.current?.files?.[0] ?? selectedResume;

    if (!jobDescription.trim()) {
      const message = "Please paste a target job description before generating your report.";
      setFormError(message);
      showToast({ tone: "error", title: "Job description required", message });
      return;
    }

    if (!selfDescription.trim() && !resumeFile) {
      const message = "Please upload a resume (PDF/DOCX) or enter a brief self-description.";
      setFormError(message);
      showToast({ tone: "error", title: "Profile details required", message });
      return;
    }

    setProgressStep(0);
    setIsSubmitting(true);

    try {
      const data = await generateReport({
        jobDescription,
        selfDescription,
        resumeFile,
        modelId: selectedModel,
      });

      if (data?._id) {
        showToast({
          tone: "success",
          title: "Interview plan ready",
          message: `Generated match report for ${data.title || "your target role"}.`,
        });
        navigate(`/interview/${data._id}`);
        return;
      }

      const message =
        data?.errorMessage ||
        "We could not generate the report with the current input. Please check your details and try again.";
      setFormError(message);
      showToast({ tone: "error", title: "Generation failed", message });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitting) {
    return (
      <div className="home-shell">
        <Navbar />
        <main id="main-content" className="loading-screen" aria-live="polite">
          <div className="ai-progress">
            <div className="ai-progress__header">
              <div className="recent-reports__icon" aria-hidden="true">
                <Loader2 size={24} strokeWidth={1.75} className="spinner-icon" />
              </div>
              <div>
                <h2>Building your personalized strategy</h2>
                <p>Comparing your profile against the job requirements...</p>
              </div>
            </div>

            <ol className="ai-progress__steps">
              {AI_PROGRESS_STEPS.map((label, idx) => {
                const isDone = idx < progressStep;
                const isActive = idx === progressStep;
                return (
                  <li
                    key={label}
                    className={`ai-progress__step ${
                      isDone
                        ? "ai-progress__step--done"
                        : isActive
                          ? "ai-progress__step--active"
                          : ""
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 size={18} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Sparkles size={18} strokeWidth={1.75} aria-hidden="true" />
                    )}
                    <span>{label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const hasJobDescription = jobDescription.trim().length > 0;
  const hasProfile = Boolean(selectedResume || selfDescription.trim().length > 0);

  return (
    <div className="home-shell">
      <Navbar />

      <main id="main-content" className="home-page">
        <header className="page-header">
          <div className="page-header__steps" aria-label="Workflow steps">
            <span className={`page-header__step ${hasJobDescription ? "page-header__step--done" : ""}`}>
              <span className="page-header__step-num">
                {hasJobDescription ? <Check size={11} strokeWidth={2.6} /> : "1"}
              </span>
              Paste job description
            </span>
            <span className={`page-header__step ${hasProfile ? "page-header__step--done" : ""}`}>
              <span className="page-header__step-num">
                {hasProfile ? <Check size={11} strokeWidth={2.6} /> : "2"}
              </span>
              Upload resume or summary
            </span>
            <span
              className={`page-header__step ${hasJobDescription && hasProfile ? "page-header__step--done" : ""}`}
            >
              <span className="page-header__step-num">3</span>
              Get match report &amp; 7-day plan
            </span>
          </div>

          <h1>
            Create Your Custom <span className="gradient-text">Interview Plan</span>
          </h1>
          <p>
            Paste your target role and upload a resume or quick summary. Skill Match AI scores your
            fit, spots skill gaps, and builds a tailored 7-day prep roadmap.
          </p>
        </header>

        <section className="interview-card" aria-label="Interview report generator">
          <div className="interview-card__body">
            <div className="panel panel--left">
              <div className="panel__header">
                <span className="panel__icon" aria-hidden="true">
                  <Briefcase size={18} strokeWidth={1.75} />
                </span>
                <h2>Target Job Description</h2>
                <button
                  type="button"
                  className="panel__quick-btn"
                  onClick={() => {
                    setFormError("");
                    setJobDescription(SAMPLE_JOB_DESCRIPTION);
                  }}
                >
                  <Wand2 size={13} strokeWidth={1.75} aria-hidden="true" />
                  Try sample JD
                </button>
                <Badge tone="accent">Required</Badge>
              </div>

              <label htmlFor="jobDescription" className="sr-only">
                Target job description
              </label>
              <textarea
                id="jobDescription"
                value={jobDescription}
                onChange={(e) => {
                  setFormError("");
                  setJobDescription(e.target.value);
                }}
                className="panel__textarea"
                placeholder={
                  "Paste the full job description here...\ne.g. 'Associate Software Engineer requires proficiency in React, Node.js, SQL, and REST APIs...'"
                }
                maxLength={5000}
              />

              <div className="char-counter-row">
                <span>Include responsibilities and required skills for best accuracy</span>
                <span
                  className={`char-counter ${
                    jobDescription.length > 4500 ? "char-counter--near" : ""
                  }`}
                >
                  {jobDescription.length} / 5000 chars
                </span>
              </div>
            </div>

            <div className="panel-divider" />

            <div className="panel panel--right">
              <div className="panel__header">
                <span className="panel__icon" aria-hidden="true">
                  <User size={18} strokeWidth={1.75} />
                </span>
                <h2>Your Profile</h2>
              </div>

              <div className="upload-section">
                <span className="section-label">
                  Upload Resume
                  <Badge tone="accent">Best Results</Badge>
                </span>

                <label
                  className={`dropzone ${isDragActive ? "dropzone--active" : ""} ${
                    selectedResume ? "dropzone--filled" : ""
                  }`}
                  htmlFor="resume"
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragActive(true);
                  }}
                  onDragEnter={(event) => {
                    event.preventDefault();
                    setIsDragActive(true);
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault();
                    setIsDragActive(false);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsDragActive(false);
                    const droppedFile = event.dataTransfer.files?.[0];
                    handleResumeFile(droppedFile);

                    if (droppedFile && isValidResumeFile(droppedFile) && resumeInputRef.current) {
                      const dataTransfer = new DataTransfer();
                      dataTransfer.items.add(droppedFile);
                      resumeInputRef.current.files = dataTransfer.files;
                    }
                  }}
                >
                  {selectedResume ? (
                    <div className="dropzone__file-row">
                      <div className="dropzone__file-meta">
                        <FileText size={20} strokeWidth={1.75} className="dropzone__icon" aria-hidden="true" />
                        <div style={{ minWidth: 0 }}>
                          <p className="dropzone__file">{selectedResume.name}</p>
                          <p className="dropzone__size">{formatFileSize(selectedResume.size)}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="dropzone__remove"
                        aria-label="Remove selected resume"
                        onClick={clearResumeFile}
                      >
                        <X size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <UploadCloud size={28} strokeWidth={1.75} className="dropzone__icon" aria-hidden="true" />
                      <p className="dropzone__title">Click to upload or drag &amp; drop</p>
                      <p className="dropzone__subtitle">PDF or DOCX &middot; Max 5 MB</p>
                    </>
                  )}

                  <input
                    ref={resumeInputRef}
                    hidden
                    type="file"
                    id="resume"
                    name="resume"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={(event) => {
                      const selectedFile = event.target.files?.[0];
                      handleResumeFile(selectedFile);
                    }}
                  />
                </label>
              </div>

              <div className="or-divider">
                <span>OR</span>
              </div>

              <div className="self-description">
                <label className="section-label" htmlFor="selfDescription">
                  Quick Self-Description
                </label>
                <textarea
                  value={selfDescription}
                  onChange={(e) => {
                    setFormError("");
                    setSelfDescription(e.target.value);
                  }}
                  id="selfDescription"
                  name="selfDescription"
                  className="panel__textarea panel__textarea--short"
                  placeholder="Briefly describe your projects, core skills, and experience if you do not have a resume handy..."
                />
              </div>

              <div className="info-box">
                <Info size={16} strokeWidth={1.75} className="info-box__icon" aria-hidden="true" />
                <p>
                  Provide either a <strong>Resume (PDF/DOCX)</strong> or a{" "}
                  <strong>Self-Description</strong> along with the job description.
                </p>
              </div>
            </div>
          </div>

          {formError ? (
            <div className="inline-alert" role="alert">
              <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="interview-card__footer">
            <div className="footer-readiness">
              <span className="footer-info">
                <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
                AI-Powered Strategy &middot; 15–30s
              </span>
              <div className="readiness-pills" aria-label="Input readiness">
                <span className={`readiness-pill ${hasJobDescription ? "readiness-pill--ready" : ""}`}>
                  {hasJobDescription ? <Check size={12} strokeWidth={2.5} /> : null}
                  Job description
                </span>
                <span className={`readiness-pill ${hasProfile ? "readiness-pill--ready" : ""}`}>
                  {hasProfile ? <Check size={12} strokeWidth={2.5} /> : null}
                  Resume or summary
                </span>
              </div>
            </div>
            <div className="interview-card__actions">
              <ModelSelector
                value={selectedModel}
                onModelChange={handleModelChange}
                disabled={isSubmitting}
              />
              <Button variant="primary" onClick={handleGenerateReport} disabled={isSubmitting}>
                <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
                Generate My Interview Strategy
              </Button>
            </div>
          </div>
        </section>

        <section className="recent-reports" aria-label="Previous interview reports">
          <div className="recent-reports__header">
            <div className="recent-reports__title-group">
              <div className="recent-reports__icon" aria-hidden="true">
                <Layers size={22} strokeWidth={1.75} />
              </div>
              <div className="recent-reports__heading">
                <h2>
                  My Recent <span className="gradient-text">Interview Plans</span>
                </h2>
                <p>Revisit saved match scores, skill gaps, and 7-day study progress</p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="reports-list" aria-busy="true" aria-label="Loading saved reports">
              {[0, 1].map((item) => (
                <div key={item} className="report-item">
                  <Skeleton width="65%" height={22} />
                  <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                    <Skeleton width={76} height={76} radius="50%" />
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
                      <Skeleton width="80%" height={14} />
                      <Skeleton width="60%" height={14} />
                      <Skeleton width="70%" height={14} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <EmptyState
                icon={AlertCircle}
                title="Could not load previous reports"
                description={error}
                action={
                  <Button variant="secondary" onClick={getReports}>
                    <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                    Retry
                  </Button>
                }
              />
            </div>
          ) : reports.length === 0 ? (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <EmptyState
                icon={FileText}
                title="No interview reports yet"
                description="Paste a job description and upload your resume above to generate your first match report."
              />
            </div>
          ) : (
            <div className="reports-list">
              {reports.map((report) => {
                const matchStatus = getMatchStatusInfo(report?.matchScore);
                const score = matchStatus.score;
                const techCount = report.technicalQuestions?.length ?? 0;
                const gapCount = report.skillGaps?.length ?? 0;
                const dayCount = report.preparationPlan?.length ?? 0;

                return (
                  <article key={report._id} className="report-item">
                    <div className="report-item__header">
                      <div className="report-item__title-wrap">
                        <div className="report-item__mini-icon" aria-hidden="true">
                          <Briefcase size={18} strokeWidth={1.75} />
                        </div>
                        <div>
                          <h3>{report.title || "Untitled Position"}</h3>
                          <p className="report-meta">
                            <Calendar size={13} strokeWidth={1.75} aria-hidden="true" />
                            <span>
                              {report.createdAt
                                ? `Generated ${new Date(report.createdAt).toLocaleDateString()}`
                                : "Saved report"}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="report-item__body">
                      <ScoreRing score={score} size={78} strokeWidth={7} label="MATCH" compact />

                      <div className="report-item__stats">
                        <div className="report-item__stat">
                          <CheckCircle2 size={15} strokeWidth={1.75} color="var(--success)" aria-hidden="true" />
                          <span>{techCount} technical questions</span>
                        </div>
                        <div className="report-item__stat">
                          <AlertCircle size={15} strokeWidth={1.75} color="var(--warning)" aria-hidden="true" />
                          <span>{gapCount} skill gaps identified</span>
                        </div>
                        <div className="report-item__stat">
                          <Calendar size={15} strokeWidth={1.75} color="var(--accent-text)" aria-hidden="true" />
                          <span>{dayCount}-day study roadmap</span>
                        </div>
                      </div>
                    </div>

                    <div className="report-item__footer">
                      <span className={`match-status-pill match-status-pill--${matchStatus.key}`}>
                        {matchStatus.label}
                      </span>
                      <div className="report-item__actions">
                        <Button to={`/interview/${report._id}/resume`} variant="ghost" size="sm">
                          <Edit3 size={14} strokeWidth={1.75} aria-hidden="true" />
                          Studio
                        </Button>
                        <Button to={`/interview/${report._id}`} variant="secondary" size="sm">
                          Open Report
                          <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <div className="mobile-sticky-cta">
        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
          {jobDescription.trim() ? "Ready to analyze" : "Add job description"}
        </span>
        <div className="interview-card__actions">
          <ModelSelector
            size="sm"
            value={selectedModel}
            onModelChange={handleModelChange}
            disabled={isSubmitting}
          />
          <Button variant="primary" size="sm" onClick={handleGenerateReport} disabled={isSubmitting}>
            <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
            Generate Report
          </Button>
        </div>
      </div>

      <Footer />
    </div>
  );
}
