import { FileWarning, RefreshCw } from "lucide-react";
import { useParams } from "react-router";
import "../style/interview.scss";
import { useInterview } from "../hooks/useInterview.js";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import Skeleton from "../../../components/Skeleton";
import EmptyState from "../../../components/EmptyState";
import Button from "../../../components/Button";
import ReportView from "../components/ReportView";
import { useToast } from "../../../hooks/useToast";

/**
 * Authenticated interview report page displaying AI-generated questions, gaps, roadmap, and PDF export.
 */
export default function Interview() {
  const { interviewId } = useParams();
  const {
    loading,
    error,
    pdfLoading,
    pdfError,
    keywordLoading,
    keywordError,
    report,
    getReportById,
    analyzeKeywords,
    getResumePdf,
  } = useInterview();
  const { showToast } = useToast();

  const handleDownloadPdf = async (options = {}) => {
    const result = await getResumePdf(interviewId, options);
    if (result?.ok) {
      showToast({
        tone: "success",
        title: "1-page resume downloaded",
        message: "Your tailored ATS-friendly PDF resume passed validation and has been saved.",
      });
    } else {
      showToast({
        tone: "error",
        title: "PDF export failed",
        message: result?.message || "Please try again in a moment.",
      });
    }
  };

  const handleAnalyzeKeywords = async (options = {}) => {
    return analyzeKeywords({
      interviewReportId: interviewId,
      modelId: options.modelId,
      forceRegenerate: options.forceRegenerate,
    });
  };

  if (loading) {
    return (
      <div className="report-shell">
        <Navbar />
        <main id="main-content" className="report-page" aria-busy="true" aria-label="Loading report">
          <div className="report-hero">
            <Skeleton width={120} height={120} radius="50%" />
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%" }}>
              <Skeleton width="140px" height={22} />
              <Skeleton width="65%" height={32} />
              <Skeleton width="85%" height={18} />
            </div>
          </div>
          <div className="report-layout">
            <div className="report-sidebar">
              <Skeleton width="100%" height={40} />
              <Skeleton width="100%" height={40} />
              <Skeleton width="100%" height={40} />
            </div>
            <div className="report-content">
              <Skeleton width="40%" height={28} />
              <Skeleton width="100%" height={90} />
              <Skeleton width="100%" height={90} />
              <Skeleton width="100%" height={90} />
            </div>
            <div className="report-summary">
              <div className="summary-card">
                <Skeleton width="50%" height={20} />
                <Skeleton width="100%" height={120} />
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className="report-shell">
        <Navbar />
        <main id="main-content" className="loading-screen">
          <EmptyState
            icon={FileWarning}
            title={error === "Interview report not found." ? "Interview report not found" : "Could not load report"}
            description={
              error === "Interview report not found."
                ? "This report may not exist or may belong to a different account."
                : error
            }
            action={
              <div className="empty-actions">
                <Button variant="primary" onClick={() => getReportById(interviewId)}>
                  <RefreshCw size={16} strokeWidth={1.75} aria-hidden="true" />
                  Retry
                </Button>
                <Button to="/app" variant="secondary">
                  Back to Workspace
                </Button>
              </div>
            }
          />
        </main>
        <Footer />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="report-shell">
        <Navbar />
        <main id="main-content" className="loading-screen">
          <EmptyState
            icon={FileWarning}
            title="Interview report not found"
            description="We could not find a report for this link. Return to your workspace to create or open a report."
            action={
              <Button to="/app" variant="primary">
                Back to Workspace
              </Button>
            }
          />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <ReportView
      report={report}
      reportId={interviewId}
      isDemo={false}
      onDownloadPdf={handleDownloadPdf}
      isDownloading={pdfLoading}
      pdfError={pdfError}
      onAnalyzeKeywords={handleAnalyzeKeywords}
      keywordLoading={keywordLoading}
      keywordError={keywordError}
    />
  );
}
