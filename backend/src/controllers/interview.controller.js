const crypto = require("crypto")
const pdfParseModule = require("pdf-parse")
const mammoth = require("mammoth")
const {
    generateInterviewReport,
    generateTailoredResume,
    analyzeJobAndCandidateEvidence,
    AiServiceError,
    ResumeValidationError
} = require("../services/ai.services")
const { renderValidatedOnePagePdf, resolveBrowserExecutablePath } = require("../services/resumePdfEngine")
const {
    tailoredResumeSchema,
    normalizeEditableResume,
    normalizeResumeStyle
} = require("../services/resumeSchema")
const { resolveAiModel, InvalidModelError } = require("../config/aiModels")
const interviewReportModel = require("../models/interviewReport.models")

const CURRENT_RESUME_VALIDATION_VERSION = 3
const inFlightKeywordJobs = new Map()
const inFlightResumeJobs = new Map()

function computeSourceInputHash({ resume, selfDescription, jobDescription }) {
    return crypto
        .createHash("sha256")
        .update(
            JSON.stringify({
                resume: String(resume || ""),
                selfDescription: String(selfDescription || ""),
                jobDescription: String(jobDescription || "")
            })
        )
        .digest("hex")
        .slice(0, 24)
}

async function extractPdfText(buffer) {
    if (typeof pdfParseModule === "function") {
        const parsedResume = await pdfParseModule(buffer)
        return parsedResume?.text || ""
    }

    const PDFParseClass = pdfParseModule?.PDFParse
    if (typeof PDFParseClass === "function") {
        const parser = new PDFParseClass({ data: buffer })
        try {
            const result = await parser.getText()
            return result?.text || ""
        } finally {
            await parser.destroy().catch(() => {})
        }
    }

    return ""
}

async function extractResumeText(file) {
    if (!file || !file.buffer) {
        return ""
    }

    const fileName = (file.originalname || "").toLowerCase()

    try {
        if (fileName.endsWith(".pdf") || file.mimetype === "application/pdf") {
            return await extractPdfText(file.buffer)
        }

        if (fileName.endsWith(".docx") || file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
            const result = await mammoth.extractRawText({ buffer: file.buffer })
            return result?.value || ""
        }
    } catch (error) {
        console.error("Resume parsing failed:", error.message)
    }

    return ""
}

function handleControllerError(res, error, fallbackMessage) {
    const statusCode =
        error instanceof AiServiceError ||
        error instanceof InvalidModelError ||
        error instanceof ResumeValidationError
            ? error.statusCode
            : 500
    return res.status(statusCode).json({
        message: error?.message || fallbackMessage,
        details: error instanceof ResumeValidationError ? error.details : undefined
    })
}

async function getOrGenerateKeywordAnalysisForReport({
    interviewReport,
    requestedModelId,
    forceRegenerate = false
}) {
    const effectiveModelId = requestedModelId || interviewReport.aiModelId
    const selectedModel = resolveAiModel(effectiveModelId)
    const sourceHash = computeSourceInputHash(interviewReport)

    const canReuseCached =
        !forceRegenerate &&
        interviewReport.keywordAnalysisReport &&
        interviewReport.keywordAnalysisHash === sourceHash &&
        (!requestedModelId || interviewReport.keywordAnalysisModelId === selectedModel.id)

    if (canReuseCached) {
        return {
            keywordAnalysisReport: interviewReport.keywordAnalysisReport,
            model: {
                id: interviewReport.keywordAnalysisModelId || selectedModel.id,
                displayName: selectedModel.displayName,
                provider: selectedModel.provider
            },
            cached: true
        }
    }

    const dedupeKey = `${interviewReport._id}:${selectedModel.id}:${forceRegenerate ? "1" : "0"}`
    if (inFlightKeywordJobs.has(dedupeKey)) {
        return inFlightKeywordJobs.get(dedupeKey)
    }

    const jobPromise = (async () => {
        const keywordAnalysisReport = await analyzeJobAndCandidateEvidence({
            resume: interviewReport.resume || "",
            selfDescription: interviewReport.selfDescription || "",
            jobDescription: interviewReport.jobDescription,
            modelId: selectedModel.id
        })

        interviewReport.keywordMatchScore = keywordAnalysisReport.alignmentScore
        interviewReport.keywordAnalysisReport = keywordAnalysisReport
        interviewReport.keywordAnalysisHash = sourceHash
        interviewReport.keywordAnalysisModelId = selectedModel.id
        await interviewReport.save()

        return {
            keywordAnalysisReport,
            model: keywordAnalysisReport.model,
            cached: false
        }
    })().finally(() => {
        inFlightKeywordJobs.delete(dedupeKey)
    })

    inFlightKeywordJobs.set(dedupeKey, jobPromise)
    return jobPromise
}

async function getOrGenerateTailoredResumeForReport({
    interviewReport,
    requestedModelId,
    forceRegenerate,
    overrideResume = null,
    overrideStyle = null,
    skipPdfRender = false
}) {
    const effectiveModelId = requestedModelId || interviewReport.tailoredResumeModelId || interviewReport.aiModelId
    const selectedModel = resolveAiModel(effectiveModelId)
    const sourceHash = computeSourceInputHash(interviewReport)
    const effectiveStyle = normalizeResumeStyle(overrideStyle || interviewReport.tailoredResumeStyle)

    if (overrideResume) {
        let keywordAnalysisReport = interviewReport.keywordAnalysisReport || null
        if (!keywordAnalysisReport) {
            try {
                const keywordResult = await getOrGenerateKeywordAnalysisForReport({
                    interviewReport,
                    requestedModelId: selectedModel.id,
                    forceRegenerate: false
                })
                keywordAnalysisReport = keywordResult.keywordAnalysisReport
            } catch (kwErr) {
                console.warn("Keyword analysis skipped during resume PDF render:", kwErr.message)
            }
        }
        const editable = normalizeEditableResume(overrideResume)
        tailoredResumeSchema.parse(editable)
        if (skipPdfRender) {
            return {
                tailoredResume: editable,
                tailoredResumeStyle: effectiveStyle,
                keywordAnalysisReport,
                pdfBuffer: null,
                atsValidation: interviewReport.tailoredResumeAtsValidation || null,
                aiModelId: selectedModel.id,
                aiModelName: selectedModel.displayName,
                aiProvider: selectedModel.provider,
                cached: false
            }
        }
        const { pdfBuffer, atsValidation } = await renderValidatedOnePagePdf(
            editable,
            keywordAnalysisReport,
            effectiveStyle
        )
        return {
            tailoredResume: editable,
            tailoredResumeStyle: effectiveStyle,
            keywordAnalysisReport,
            pdfBuffer,
            atsValidation,
            aiModelId: selectedModel.id,
            aiModelName: selectedModel.displayName,
            aiProvider: selectedModel.provider,
            cached: false
        }
    }

    const canReuseCached =
        !forceRegenerate &&
        interviewReport.tailoredResume &&
        interviewReport.tailoredResumeSourceHash === sourceHash &&
        interviewReport.tailoredResumeValidationVersion === CURRENT_RESUME_VALIDATION_VERSION

    if (canReuseCached) {
        const editable = normalizeEditableResume(interviewReport.tailoredResume)
        tailoredResumeSchema.parse(editable)
        const keywordAnalysisReport = interviewReport.keywordAnalysisReport || null

        if (skipPdfRender) {
            return {
                tailoredResume: editable,
                tailoredResumeStyle: effectiveStyle,
                keywordAnalysisReport,
                pdfBuffer: null,
                atsValidation: interviewReport.tailoredResumeAtsValidation || null,
                aiModelId: interviewReport.tailoredResumeModelId || selectedModel.id,
                aiModelName: selectedModel.displayName,
                aiProvider: selectedModel.provider,
                cached: true
            }
        }

        const { pdfBuffer, atsValidation } = await renderValidatedOnePagePdf(
            editable,
            keywordAnalysisReport,
            effectiveStyle
        )

        return {
            tailoredResume: editable,
            tailoredResumeStyle: effectiveStyle,
            keywordAnalysisReport,
            pdfBuffer,
            atsValidation,
            aiModelId: interviewReport.tailoredResumeModelId || selectedModel.id,
            aiModelName: selectedModel.displayName,
            aiProvider: selectedModel.provider,
            cached: true
        }
    }

    const dedupeKey = `${interviewReport._id}:${selectedModel.id}:${forceRegenerate ? "1" : "0"}:${skipPdfRender ? "1" : "0"}`
    if (inFlightResumeJobs.has(dedupeKey)) {
        return inFlightResumeJobs.get(dedupeKey)
    }

    const jobPromise = (async () => {
        const keywordResult = await getOrGenerateKeywordAnalysisForReport({
            interviewReport,
            requestedModelId: selectedModel.id,
            forceRegenerate: Boolean(forceRegenerate)
        })

        const generated = await generateTailoredResume({
            resume: interviewReport.resume || "",
            selfDescription: interviewReport.selfDescription || "",
            jobDescription: interviewReport.jobDescription,
            modelId: selectedModel.id,
            keywordAnalysisReport: keywordResult.keywordAnalysisReport,
            skipPdfRender
        })

        const editableGenerated = normalizeEditableResume(generated.tailoredResume)

        interviewReport.tailoredResume = editableGenerated
        interviewReport.tailoredResumeStyle = effectiveStyle
        interviewReport.tailoredResumeModelId = generated.aiModelId
        interviewReport.tailoredResumeProvider = generated.aiProvider
        interviewReport.tailoredResumeGeneratedAt = new Date()
        interviewReport.tailoredResumeSourceHash = sourceHash
        interviewReport.tailoredResumeValidationVersion = CURRENT_RESUME_VALIDATION_VERSION
        if (generated.atsValidation) {
            interviewReport.tailoredResumeAtsValidation = generated.atsValidation
        }
        await interviewReport.save()

        return {
            ...generated,
            tailoredResume: editableGenerated,
            tailoredResumeStyle: effectiveStyle,
            cached: false
        }
    })().finally(() => {
        inFlightResumeJobs.delete(dedupeKey)
    })

    inFlightResumeJobs.set(dedupeKey, jobPromise)
    return jobPromise
}

/**
 * @description Controller to generate interview report based on user self description, resume, job description, and selected AI model.
 */
async function generateInterViewReportController(req, res) {
    const { selfDescription, jobDescription, modelId } = req.body
    const resumeFile = req.file

    if (!jobDescription || !jobDescription.trim()) {
        return res.status(400).json({
            message: "Job description is required."
        })
    }

    if (!resumeFile && (!selfDescription || !selfDescription.trim())) {
        return res.status(400).json({
            message: "Either a resume file or self description is required."
        })
    }

    let selectedModel
    try {
        selectedModel = resolveAiModel(modelId)
    } catch (error) {
        return handleControllerError(res, error, "Invalid AI model selected.")
    }

    try {
        const resumeText = await extractResumeText(resumeFile)
        const sourceHash = computeSourceInputHash({
            resume: resumeText,
            selfDescription: selfDescription || "",
            jobDescription
        })

        const interViewReportByAi = await generateInterviewReport({
            resume: resumeText,
            selfDescription: selfDescription || "",
            jobDescription,
            modelId: selectedModel.id
        })

        let keywordAnalysisReport = null
        let keywordMatchScore
        try {
            keywordAnalysisReport = await analyzeJobAndCandidateEvidence({
                resume: resumeText,
                selfDescription: selfDescription || "",
                jobDescription,
                modelId: selectedModel.id
            })
            keywordMatchScore = keywordAnalysisReport.alignmentScore
        } catch (keywordError) {
            console.warn("Initial keyword analysis skipped:", keywordError.message)
        }

        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeText,
            selfDescription: selfDescription || "",
            jobDescription,
            ...interViewReportByAi,
            ...(keywordAnalysisReport
                ? {
                      keywordMatchScore,
                      keywordAnalysisReport,
                      keywordAnalysisHash: sourceHash,
                      keywordAnalysisModelId: selectedModel.id
                  }
                : {})
        })

        return res.status(201).json({
            message: "Interview report generated successfully.",
            interviewReport
        })
    } catch (error) {
        return handleControllerError(res, error, "Unable to generate interview report right now. Please try again.")
    }
}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {
    const { interviewId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}

/**
 * @description Controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel
        .find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .select("-resume -selfDescription -jobDescription -tailoredResume -keywordAnalysisReport -tailoredResumeVersions -tailoredJobContext -__v")

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    })
}

/**
 * @description Controller to analyze or retrieve deterministic keyword matching for an owned report.
 */
async function analyzeReportKeywordsController(req, res) {
    const { interviewReportId } = req.params
    const { modelId, forceRegenerate } = req.body || {}

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    try {
        const result = await getOrGenerateKeywordAnalysisForReport({
            interviewReport,
            requestedModelId: modelId,
            forceRegenerate: Boolean(forceRegenerate)
        })

        return res.status(200).json({
            message: "Job-specific keyword analysis ready.",
            keywordAnalysisReport: result.keywordAnalysisReport,
            model: result.model,
            cached: result.cached
        })
    } catch (error) {
        return handleControllerError(
            res,
            error,
            "Unable to analyze job keywords right now. Please try again."
        )
    }
}

/**
 * @description Controller to preview structured tailored resume and ATS validation for an owned report.
 */
async function previewTailoredResumeController(req, res) {
    const { interviewReportId } = req.params
    const { modelId, forceRegenerate, tailoredResume, tailoredResumeStyle } = req.body || {}

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    try {
        const skipPdfRender = Boolean(process.env.VERCEL && !resolveBrowserExecutablePath())
        const result = await getOrGenerateTailoredResumeForReport({
            interviewReport,
            requestedModelId: modelId,
            forceRegenerate: Boolean(forceRegenerate),
            overrideResume: tailoredResume || null,
            overrideStyle: tailoredResumeStyle || null,
            skipPdfRender
        })

        return res.status(200).json({
            message: "Tailored resume preview ready.",
            tailoredResume: result.tailoredResume,
            tailoredResumeStyle: result.tailoredResumeStyle,
            atsValidation: result.atsValidation,
            keywordAnalysisReport: result.keywordAnalysisReport,
            model: {
                id: result.aiModelId,
                displayName: result.aiModelName,
                provider: result.aiProvider
            },
            cached: result.cached
        })
    } catch (error) {
        return handleControllerError(res, error, "Unable to generate tailored resume preview right now. Please try again.")
    }
}

/**
 * @description Controller to generate and return a validated A4 ATS PDF resume for an owned report.
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params
    const { modelId, forceRegenerate, tailoredResume, tailoredResumeStyle } = req.body || {}

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    try {
        const skipPdfRender = Boolean(process.env.VERCEL && !resolveBrowserExecutablePath())
        const result = await getOrGenerateTailoredResumeForReport({
            interviewReport,
            requestedModelId: modelId,
            forceRegenerate: Boolean(forceRegenerate),
            overrideResume: tailoredResume || null,
            overrideStyle: tailoredResumeStyle || null,
            skipPdfRender
        })

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`,
            "X-AI-Model-Id": result.aiModelId,
            "X-AI-Model-Name": result.aiModelName,
            "X-ATS-Page-Count": String(result.atsValidation?.pageCount || 1),
            "X-ATS-Validation-Status": result.atsValidation?.overallStatus || "Passed"
        })

        return res.send(result.pdfBuffer)
    } catch (error) {
        return handleControllerError(res, error, "Unable to generate the tailored resume PDF right now. Please try again.")
    }
}

module.exports = {
    generateInterViewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    analyzeReportKeywordsController,
    previewTailoredResumeController,
    generateResumePdfController,
    getOrGenerateTailoredResumeForReport,
    handleControllerError
}
