/* eslint-disable react-refresh/only-export-components */
import { createContext, useState } from "react";

export const InterviewContext = createContext();

export const InterviewProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);
  const [reports, setReports] = useState([]);
  const [resumePreview, setResumePreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const [pdfError, setPdfError] = useState("");
  const [keywordError, setKeywordError] = useState("");

  return (
    <InterviewContext.Provider
      value={{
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
      }}
    >
      {children}
    </InterviewContext.Provider>
  );
};