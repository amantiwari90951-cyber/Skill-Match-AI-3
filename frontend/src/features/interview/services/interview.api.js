import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.DEV
        ? `http://${window.location.hostname}:3000`
        : window.location.origin,
    withCredentials: true,
    timeout: 150000,
})


/**
 * @description Service to generate interview report based on user self description, resume, job description, and selected AI model.
 */
export const generateInterviewReport = async ({ jobDescription, selfDescription, resumeFile, modelId }) => {

    const formData = new FormData()
    formData.append("jobDescription", jobDescription || "")
    formData.append("selfDescription", selfDescription || "")
    if (modelId) {
        formData.append("modelId", modelId)
    }

    if (resumeFile) {
        formData.append("resume", resumeFile)
    }

    const response = await api.post("/api/interview/", formData, {
        headers: {
            "Content-Type": "multipart/form-data"
        }
    })

    return response.data

}


/**
 * @description Service to get interview report by interviewId.
 */
export const getInterviewReportById = async (interviewId) => {
    const response = await api.get(`/api/interview/report/${interviewId}`)

    return response.data
}


/**
 * @description Service to get all interview reports of logged in user.
 */
export const getAllInterviewReports = async () => {
    const response = await api.get("/api/interview/")

    return response.data
}


/**
 * @description Service to analyze or retrieve deterministic keyword matching for a report.
 */
export const analyzeReportKeywords = async ({ interviewReportId, modelId, forceRegenerate = false }) => {
    const response = await api.post(`/api/interview/keywords/${interviewReportId}`, {
        modelId,
        forceRegenerate
    })

    return response.data
}


/**
 * @description Service to generate or retrieve cached structured tailored resume preview and ATS validation.
 */
export const previewTailoredResume = async ({
    interviewReportId,
    modelId,
    forceRegenerate = false,
    tailoredResume = null,
    tailoredResumeStyle = null
}) => {
    const response = await api.post(`/api/interview/resume/preview/${interviewReportId}`, {
        modelId,
        forceRegenerate,
        ...(tailoredResume ? { tailoredResume } : {}),
        ...(tailoredResumeStyle ? { tailoredResumeStyle } : {})
    })

    return response.data
}


/**
 * @description Service to generate validated 1-page ATS resume pdf based on user profile and job description.
 */
export const generateResumePdf = async ({
    interviewReportId,
    modelId,
    forceRegenerate = false,
    tailoredResume = null,
    tailoredResumeStyle = null
}) => {
    const response = await api.post(
        `/api/interview/resume/pdf/${interviewReportId}`,
        {
            modelId,
            forceRegenerate,
            ...(tailoredResume ? { tailoredResume } : {}),
            ...(tailoredResumeStyle ? { tailoredResumeStyle } : {})
        },
        { responseType: "blob" }
    )

    return response
}


/**
 * @description Service to load the interactive resume editor workspace document, style, and version history.
 */
export const fetchResumeEditorState = async ({ interviewReportId, modelId, signal }) => {
    const response = await api.get(`/api/interview/resume/editor/${interviewReportId}`, {
        params: modelId ? { modelId } : undefined,
        signal
    })

    return response.data
}


/**
 * @description Service to save resume content and style edits with optimistic revision concurrency.
 */
export const saveResumeEditorState = async ({
    interviewReportId,
    tailoredResume,
    tailoredResumeStyle,
    expectedRevision,
    createSnapshot = false,
    snapshotLabel = "Manual edit",
    source = "manual"
}) => {
    const response = await api.put(`/api/interview/resume/editor/${interviewReportId}`, {
        tailoredResume,
        tailoredResumeStyle,
        expectedRevision,
        createSnapshot,
        snapshotLabel,
        source
    })

    return response.data
}


/**
 * @description Service to restore an earlier saved checkpoint from resume version history.
 */
export const restoreResumeVersion = async ({ interviewReportId, versionId, expectedRevision }) => {
    const response = await api.post(`/api/interview/resume/restore/${interviewReportId}`, {
        versionId,
        expectedRevision
    })

    return response.data
}


/**
 * @description Service to generate 1-3 localized AI rewrite alternatives for a selected text or entry.
 */
export const requestAiResumeEdit = async ({
    interviewReportId,
    targetId,
    sectionLabel,
    originalText,
    selectedText,
    instruction,
    surroundingContext,
    modelId
}) => {
    const response = await api.post(`/api/interview/resume/ai-edit/${interviewReportId}`, {
        targetId,
        sectionLabel,
        originalText,
        selectedText,
        instruction,
        surroundingContext,
        modelId
    })

    return response.data
}


/**
 * @description Service to extract job posting URL or analyze JD text and generate evidence-based tailoring suggestions.
 */
export const tailorResumeWithJob = async ({
    interviewReportId,
    jobUrl,
    jobDescriptionText,
    modelId,
    currentResume
}) => {
    const response = await api.post(`/api/interview/resume/tailor-job/${interviewReportId}`, {
        jobUrl,
        jobDescriptionText,
        modelId,
        currentResume
    })

    return response.data
}