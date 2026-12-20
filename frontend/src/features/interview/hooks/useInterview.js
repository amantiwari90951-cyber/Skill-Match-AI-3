import { useCallback, useContext, useEffect, useState } from "react";
import { useParams } from "react-router";
import {
  analyzeReportKeywords,
  generateInterviewReport,
  generateResumePdf,
  getAllInterviewReports,
  getInterviewReportById,
  previewTailoredResume,
} from "../services/interview.api";
import { InterviewContext } from "../interview.context";

async function extractAxiosErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) return parsed.message;
    } catch {
      // Keep fallback if blob is not JSON
    }
  }
  if (data?.message) return data.message;
  if (err?.code === "ECONNABORTED" || /timeout/i.test(err?.message || "")) {
    return "The AI model request timed out. Please retry or select another model.";
  }
  return fallback;
}

export const useInterview = () => {
  const context = useContext(InterviewContext);
  const { interviewId } = useParams();
  const [pdfLoading, setPdfLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [keywordLoading, setKeywordLoading] = useState(false);

  if (!context) {
    throw new Error("useInterview must be used within an InterviewProvider");
  }

  const {
    loading,
    setLoading,
    error,
    setError,
    report,
    setReport,
    reports,
    setReports,
    resumePreview,
    setResumePreview,
    previewError,
    setPreviewError,
    pdfError,
    setPdfError,
    keywordError,
    setKeywordError,
  } = context;

  const generateReport = useCallback(
    async ({ jobDescription, selfDescription, resumeFile, modelId }) => {
      setLoading(true);
      try {
        const response = await generateInterviewReport({
          jobDescription,
          selfDescription,
          resumeFile,
          modelId,
        });
        const nextReport = response?.interviewReport ?? response;
        setReport(nextReport);
        return nextReport;
      } catch (err) {
        const msg = await extractAxiosErrorMessage(
          err,
          "Unable to generate the interview report right now. Please try again."
        );
        return { errorMessage: msg };
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setReport]
  );

  const getReportById = useCallback(
    async (id) => {
      setLoading(true);
      setError("");
      setResumePreview(null);
      setPreviewError("");
      setPdfError("");
      setKeywordError("");
      try {
        const response = await getInterviewReportById(id);
        const nextReport = response?.interviewReport ?? response;
        setReport(nextReport);
        return nextReport;
      } catch (err) {
        const status = err?.response?.status;
        if (status === 404) {
          setReport(null);
          setError("Interview report not found.");
        } else {
          setError(
            err?.response?.data?.message ||
              "Could not load this interview report. Please check your connection and retry."
          );
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, setReport, setResumePreview, setPreviewError, setPdfError, setKeywordError]
  );

  const getReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getAllInterviewReports();
      const nextReports = response?.interviewReports ?? [];
      setReports(nextReports);
      return nextReports;
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load your previous reports. Please try again."
      );
      return [];
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setReports]);

  const analyzeKeywords = useCallback(
    async ({ interviewReportId, modelId, forceRegenerate = false }) => {
      setKeywordLoading(true);
      setKeywordError("");
      try {
        const data = await analyzeReportKeywords({
          interviewReportId,
          modelId,
          forceRegenerate,
        });
        if (data?.keywordAnalysisReport) {
          setReport((prev) =>
            prev
              ? {
                  ...prev,
                  keywordMatchScore: data.keywordAnalysisReport.alignmentScore,
                  keywordAnalysisReport: data.keywordAnalysisReport,
                }
              : prev
          );
        }
        return { ok: true, data };
      } catch (err) {
        const msg = await extractAxiosErrorMessage(
          err,
          "Unable to run keyword analysis right now. Please try again."
        );
        setKeywordError(msg);
        return { ok: false, message: msg };
      } finally {
        setKeywordLoading(false);
      }
    },
    [setKeywordError, setReport]
  );

  const previewResume = useCallback(
    async ({ interviewReportId, modelId, forceRegenerate = false }) => {
      setPreviewLoading(true);
      setPreviewError("");
      try {
        const data = await previewTailoredResume({
          interviewReportId,
          modelId,
          forceRegenerate,
        });
        setResumePreview(data);
        if (data?.keywordAnalysisReport) {
          setReport((prev) =>
            prev
              ? {
                  ...prev,
                  keywordMatchScore: data.keywordAnalysisReport.alignmentScore,
                  keywordAnalysisReport: data.keywordAnalysisReport,
                }
              : prev
          );
        }
        return { ok: true, data };
      } catch (err) {
        const msg = await extractAxiosErrorMessage(
          err,
          "Unable to generate the tailored resume preview right now. Please try again."
        );
        setPreviewError(msg);
        return { ok: false, message: msg };
      } finally {
        setPreviewLoading(false);
      }
    },
    [setResumePreview, setPreviewError, setReport]
  );

  const getResumePdf = useCallback(
    async (interviewReportId, options = {}) => {
      const { modelId, forceRegenerate = false } =
        typeof options === "object" && options !== null ? options : {};
      setPdfLoading(true);
      setPdfError("");
      try {
        const response = await generateResumePdf({
          interviewReportId,
          modelId,
          forceRegenerate,
        });
        const pdfBlob = response?.data ?? response;
        const blob =
          pdfBlob instanceof Blob ? pdfBlob : new Blob([pdfBlob], { type: "application/pdf" });
        if (blob.type === "application/json") {
          const text = await blob.text();
          let parsedMsg = "";
          try {
            parsedMsg = JSON.parse(text)?.message || "";
          } catch {
            // Keep default message
          }
          throw new Error(parsedMsg || "Unable to generate the tailored resume PDF.");
        }
        if (blob.size < 100) {
          throw new Error("Received an empty PDF file from the server. Please try again.");
        }
        const fileUrl = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        const contentDisposition =
          response?.headers?.["content-disposition"] ||
          response?.headers?.["Content-Disposition"] ||
          "";
        const matches = contentDisposition.match(/filename\s*=\s*"?([^";]+)"?/) ?? null;
        const filename = matches?.[1] || `resume_${interviewReportId}.pdf`;

        link.href = fileUrl;
        link.download = filename;
        link.rel = "noopener";
        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => window.URL.revokeObjectURL(fileUrl), 1500);
        return { ok: true };
      } catch (err) {
        const msg = await extractAxiosErrorMessage(
          err,
          "Unable to download the tailored resume PDF right now. Please try again."
        );
        setPdfError(msg);
        return { ok: false, message: msg };
      } finally {
        setPdfLoading(false);
      }
    },
    [setPdfError]
  );

  useEffect(() => {
    if (interviewId) {
      getReportById(interviewId);
    } else {
      getReports();
    }
  }, [interviewId, getReportById, getReports]);

  return {
    loading,
    error,
    pdfLoading,
    pdfError,
    previewLoading,
    previewError,
    keywordLoading,
    keywordError,
    resumePreview,
    report,
    reports,
    generateReport,
    getReportById,
    getReports,
    analyzeKeywords,
    previewResume,
    getResumePdf,
  };
};
