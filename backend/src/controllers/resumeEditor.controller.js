const crypto = require("crypto")
const { z } = require("zod")
const interviewReportModel = require("../models/interviewReport.models")
const { resolveAiModel, InvalidModelError } = require("../config/aiModels")
const {
    AiServiceError,
    ResumeValidationError,
    analyzeJobAndCandidateEvidence
} = require("../services/ai.services")
const {
    tailoredResumeSchema,
    normalizeEditableResume,
    normalizeResumeStyle
} = require("../services/resumeSchema")
const {
    JobUrlExtractionError,
    extractJobDescriptionFromUrl
} = require("../services/jobUrlExtractor")
const {
    generateLocalizedResumeEdit,
    generateJobTailoringSuggestions
} = require("../services/aiResumeEditor")
const { getOrGenerateTailoredResumeForReport } = require("./interview.controller")

const MAX_VERSION_HISTORY = 20
const inFlightEditorInit = new Map()

function handleEditorError(res, error, fallbackMessage) {
    if (error instanceof z.ZodError) {
        return res.status(400).json({
            message: "Invalid resume or style payload.",
            issues: error.issues?.map((i) => `${i.path.join(".")}: ${i.message}`)
        })
    }

    if (error instanceof JobUrlExtractionError) {
        return res.status(error.statusCode).json({
            message: error.message,
            code: error.code,
            requiresManualPaste: true
        })
    }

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

function serializeVersionsMeta(versions) {
    if (!Array.isArray(versions)) return []
    return versions
        .map((v) => ({
            versionId: v.versionId,
            label: v.label,
            savedAt: v.savedAt,
            source: v.source || "manual"
        }))
        .reverse()
}

function createVersionSnapshot({ tailoredResume, tailoredResumeStyle, label, source }) {
    return {
        versionId: `ver_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
        label: String(label || "Saved checkpoint").slice(0, 80),
        savedAt: new Date().toISOString(),
        source: source || "manual",
        tailoredResume,
        tailoredResumeStyle
    }
}

/**
 * @route GET /api/interview/resume/editor/:interviewReportId
 * @description Loads (or initializes) the editable resume workspace state for an owned interview report.
 */
async function getResumeEditorStateController(req, res) {
    const { interviewReportId } = req.params
    const requestedModelId = typeof req.query?.modelId === "string" ? req.query.modelId.trim() : ""

    const existingReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!existingReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    try {
        const activeModel = resolveAiModel(
            requestedModelId || existingReport.tailoredResumeModelId || existingReport.aiModelId
        )
        const initKey = `${req.user.id}:${interviewReportId}:${activeModel.id}`

        const buildWorkspacePayload = async () => {
            const interviewReport = await interviewReportModel.findOne({
                _id: interviewReportId,
                user: req.user.id
            })

            if (!interviewReport) {
                throw new Error("Interview report not found.")
            }

            let resumeData = interviewReport.tailoredResume
            let styleData = normalizeResumeStyle(interviewReport.tailoredResumeStyle)
            let atsValidation = interviewReport.tailoredResumeAtsValidation || null
            let keywordAnalysisReport = interviewReport.keywordAnalysisReport || null
            let resolvedModel = activeModel

            if (!resumeData) {
                const generated = await getOrGenerateTailoredResumeForReport({
                    interviewReport,
                    requestedModelId: activeModel.id,
                    forceRegenerate: false,
                    skipPdfRender: true
                })
                resumeData = generated.tailoredResume
                styleData = generated.tailoredResumeStyle || styleData
                atsValidation = generated.atsValidation || atsValidation
                keywordAnalysisReport = generated.keywordAnalysisReport || keywordAnalysisReport
                if (generated.aiModelId) {
                    resolvedModel = resolveAiModel(generated.aiModelId)
                }
            } else if (interviewReport.tailoredResumeModelId && !requestedModelId) {
                resolvedModel = resolveAiModel(interviewReport.tailoredResumeModelId)
            }

            const editableResume = normalizeEditableResume(resumeData)
            let versions = Array.isArray(interviewReport.tailoredResumeVersions)
                ? [...interviewReport.tailoredResumeVersions]
                : []

            if (versions.length === 0) {
                versions.push(
                    createVersionSnapshot({
                        tailoredResume: editableResume,
                        tailoredResumeStyle: styleData,
                        label: "Initial generated resume",
                        source: "initial"
                    })
                )
                interviewReport.tailoredResume = editableResume
                interviewReport.tailoredResumeStyle = styleData
                interviewReport.tailoredResumeVersions = versions
                if (!interviewReport.tailoredResumeRevision) {
                    interviewReport.tailoredResumeRevision = 1
                }
                await interviewReport.save()
            }

            return {
                message: "Resume editor workspace loaded.",
                reportMeta: {
                    _id: interviewReport._id,
                    title: interviewReport.title,
                    aiModelId: resolvedModel.id,
                    aiModelName: resolvedModel.displayName,
                    reportAiModelId: interviewReport.aiModelId || resolvedModel.id,
                    hasSourceResumeText: Boolean(interviewReport.resume || interviewReport.selfDescription)
                },
                tailoredResume: editableResume,
                tailoredResumeStyle: styleData,
                revision: interviewReport.tailoredResumeRevision || 1,
                atsValidation,
                keywordAnalysisReport,
                tailoredJobContext: interviewReport.tailoredJobContext || null,
                versionsMeta: serializeVersionsMeta(versions)
            }
        }

        let pending = inFlightEditorInit.get(initKey)
        if (!pending) {
            pending = buildWorkspacePayload().finally(() => {
                inFlightEditorInit.delete(initKey)
            })
            inFlightEditorInit.set(initKey, pending)
        }

        const payload = await pending
        return res.status(200).json(payload)
    } catch (error) {
        return handleEditorError(res, error, "Unable to initialize the resume editor right now.")
    }
}

/**
 * @route PUT /api/interview/resume/editor/:interviewReportId
 * @description Saves structured resume edits and style settings to MongoDB with optimistic concurrency.
 */
async function saveResumeEditorStateController(req, res) {
    const { interviewReportId } = req.params
    const {
        tailoredResume,
        tailoredResumeStyle,
        expectedRevision,
        createSnapshot = false,
        snapshotLabel = "Manual edit",
        source = "manual"
    } = req.body || {}

    if (!tailoredResume) {
        return res.status(400).json({ message: "tailoredResume payload is required." })
    }

    const existingReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!existingReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const currentRevision = existingReport.tailoredResumeRevision || 1
    if (typeof expectedRevision === "number" && expectedRevision !== currentRevision) {
        return res.status(409).json({
            message: "This resume has a newer saved revision in another window. Reload to sync changes.",
            currentRevision
        })
    }

    try {
        const editableResume = normalizeEditableResume(tailoredResume)
        tailoredResumeSchema.parse(editableResume)
        const normalizedStyle = normalizeResumeStyle(
            tailoredResumeStyle || existingReport.tailoredResumeStyle
        )

        const nextRevision = currentRevision + 1
        let versions = Array.isArray(existingReport.tailoredResumeVersions)
            ? [...existingReport.tailoredResumeVersions]
            : []

        if (createSnapshot) {
            versions.push(
                createVersionSnapshot({
                    tailoredResume: editableResume,
                    tailoredResumeStyle: normalizedStyle,
                    label: snapshotLabel,
                    source
                })
            )
            if (versions.length > MAX_VERSION_HISTORY) {
                versions = versions.slice(-MAX_VERSION_HISTORY)
            }
        }

        const concurrencyFilter =
            currentRevision === 1
                ? {
                      _id: interviewReportId,
                      user: req.user.id,
                      $or: [
                          { tailoredResumeRevision: 1 },
                          { tailoredResumeRevision: { $exists: false } }
                      ]
                  }
                : {
                      _id: interviewReportId,
                      user: req.user.id,
                      tailoredResumeRevision: currentRevision
                  }

        const updated = await interviewReportModel.findOneAndUpdate(
            concurrencyFilter,
            {
                $set: {
                    tailoredResume: editableResume,
                    tailoredResumeStyle: normalizedStyle,
                    tailoredResumeRevision: nextRevision,
                    tailoredResumeGeneratedAt: new Date(),
                    tailoredResumeVersions: versions
                }
            },
            { returnDocument: "after" }
        )

        if (!updated) {
            return res.status(409).json({
                message: "Concurrent save detected. Please reload the latest resume version."
            })
        }

        return res.status(200).json({
            message: "Resume saved.",
            tailoredResume: editableResume,
            tailoredResumeStyle: normalizedStyle,
            revision: nextRevision,
            savedAt: updated.tailoredResumeGeneratedAt,
            versionsMeta: serializeVersionsMeta(versions)
        })
    } catch (error) {
        return handleEditorError(res, error, "Unable to save resume changes.")
    }
}

/**
 * @route POST /api/interview/resume/restore/:interviewReportId
 * @description Restores an earlier saved resume & style snapshot from version history.
 */
async function restoreResumeVersionController(req, res) {
    const { interviewReportId } = req.params
    const { versionId, expectedRevision } = req.body || {}

    if (!versionId) {
        return res.status(400).json({ message: "versionId is required." })
    }

    const existingReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!existingReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const currentRevision = existingReport.tailoredResumeRevision || 1
    if (typeof expectedRevision === "number" && expectedRevision !== currentRevision) {
        return res.status(409).json({
            message: "Resume changed before restore completed. Please refresh.",
            currentRevision
        })
    }

    const targetSnapshot = (existingReport.tailoredResumeVersions || []).find(
        (v) => v.versionId === versionId
    )
    if (!targetSnapshot) {
        return res.status(404).json({ message: "Requested version snapshot was not found." })
    }

    try {
        const restoredResume = normalizeEditableResume(targetSnapshot.tailoredResume)
        const restoredStyle = normalizeResumeStyle(targetSnapshot.tailoredResumeStyle)
        const nextRevision = currentRevision + 1

        let versions = [...(existingReport.tailoredResumeVersions || [])]
        versions.push(
            createVersionSnapshot({
                tailoredResume: restoredResume,
                tailoredResumeStyle: restoredStyle,
                label: `Restored: ${targetSnapshot.label}`,
                source: "restore"
            })
        )
        if (versions.length > MAX_VERSION_HISTORY) {
            versions = versions.slice(-MAX_VERSION_HISTORY)
        }

        existingReport.tailoredResume = restoredResume
        existingReport.tailoredResumeStyle = restoredStyle
        existingReport.tailoredResumeRevision = nextRevision
        existingReport.tailoredResumeVersions = versions
        existingReport.tailoredResumeGeneratedAt = new Date()
        await existingReport.save()

        return res.status(200).json({
            message: "Version restored.",
            tailoredResume: restoredResume,
            tailoredResumeStyle: restoredStyle,
            revision: nextRevision,
            versionsMeta: serializeVersionsMeta(versions)
        })
    } catch (error) {
        return handleEditorError(res, error, "Unable to restore that resume version.")
    }
}

/**
 * @route POST /api/interview/resume/ai-edit/:interviewReportId
 * @description Generates localized, reviewable AI rewrite alternatives for a selected text/entry.
 */
async function aiEditResumeController(req, res) {
    const { interviewReportId } = req.params
    const {
        targetId,
        sectionLabel,
        originalText,
        selectedText,
        instruction,
        surroundingContext,
        modelId
    } = req.body || {}

    if (!targetId || !originalText || !instruction || !String(instruction).trim()) {
        return res.status(400).json({
            message: "targetId, originalText, and instruction are required for AI editing."
        })
    }

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    try {
        const selectedModel = resolveAiModel(
            modelId || interviewReport.tailoredResumeModelId || interviewReport.aiModelId
        )

        const candidateSourceText = [
            interviewReport.resume,
            interviewReport.selfDescription
        ]
            .filter(Boolean)
            .join("\n")

        const jobDescContext =
            interviewReport.tailoredJobContext?.jobDescriptionText ||
            interviewReport.jobDescription ||
            ""

        const result = await generateLocalizedResumeEdit({
            targetId: String(targetId).trim(),
            sectionLabel: String(sectionLabel || "").trim(),
            originalText: String(originalText),
            selectedText: selectedText ? String(selectedText) : undefined,
            instruction: String(instruction).trim(),
            surroundingContext: surroundingContext ? String(surroundingContext) : "",
            candidateSourceText,
            jobDescription: jobDescContext,
            modelId: selectedModel.id
        })

        return res.status(200).json(result)
    } catch (error) {
        return handleEditorError(res, error, "Unable to generate AI rewrite suggestions right now.")
    }
}

/**
 * @route POST /api/interview/resume/tailor-job/:interviewReportId
 * @description Extracts job posting text (SSRF-safe URL or manual paste), runs deterministic keyword match,
 * and proposes reviewable, evidence-based localized improvements without fabricating skills.
 */
async function tailorResumeWithJobController(req, res) {
    const { interviewReportId } = req.params
    const { jobUrl, jobDescriptionText, currentResume, modelId } = req.body || {}

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    try {
        const selectedModel = resolveAiModel(
            modelId || interviewReport.tailoredResumeModelId || interviewReport.aiModelId
        )

        let extractedInfo = null
        let effectiveJobDescription = String(jobDescriptionText || "").trim()

        if (jobUrl && String(jobUrl).trim()) {
            extractedInfo = await extractJobDescriptionFromUrl(jobUrl)
            if (!effectiveJobDescription) {
                effectiveJobDescription = extractedInfo.extractedText
            }
        }

        if (!effectiveJobDescription || effectiveJobDescription.length < 30) {
            return res.status(400).json({
                message: "Please provide a valid job posting URL or paste a detailed job description (at least 30 characters)."
            })
        }

        const editableResume = normalizeEditableResume(
            currentResume || interviewReport.tailoredResume
        )

        const candidateSourceText = [
            interviewReport.resume,
            interviewReport.selfDescription
        ]
            .filter(Boolean)
            .join("\n")

        // Use factual source text (or resume summary + projects/experience if uploaded text was absent)
        const matchingCorpus = candidateSourceText.trim()
            ? candidateSourceText
            : JSON.stringify(editableResume)

        const keywordAnalysisReport = await analyzeJobAndCandidateEvidence({
            resume: matchingCorpus,
            selfDescription: interviewReport.selfDescription || "",
            jobDescription: effectiveJobDescription,
            modelId: selectedModel.id
        })

        const tailoringPlan = await generateJobTailoringSuggestions({
            resume: editableResume,
            keywordAnalysisReport,
            candidateSourceText: matchingCorpus,
            modelId: selectedModel.id
        })

        const jobInfo = {
            url: extractedInfo?.url || (jobUrl ? String(jobUrl).trim() : undefined),
            jobTitle:
                keywordAnalysisReport.jobProfile?.jobTitle ||
                extractedInfo?.jobTitle ||
                "Target Role",
            companyName:
                keywordAnalysisReport.jobProfile?.companyName ||
                extractedInfo?.companyName ||
                undefined,
            location: extractedInfo?.location || undefined,
            requiredExperience: keywordAnalysisReport.jobProfile?.requiredExperience || undefined,
            extractedPreview: effectiveJobDescription.slice(0, 600)
        }

        interviewReport.tailoredJobContext = {
            ...jobInfo,
            jobDescriptionText: effectiveJobDescription.slice(0, 12000),
            keywordAnalysisReport,
            updatedAt: new Date().toISOString()
        }
        await interviewReport.save()

        return res.status(200).json({
            message: "Job posting analyzed with evidence-based tailoring suggestions.",
            jobInfo,
            keywordAnalysisReport,
            tailoringPlan,
            model: {
                id: selectedModel.id,
                displayName: selectedModel.displayName,
                provider: selectedModel.provider
            }
        })
    } catch (error) {
        return handleEditorError(res, error, "Unable to tailor resume for this job posting right now.")
    }
}

module.exports = {
    getResumeEditorStateController,
    saveResumeEditorStateController,
    restoreResumeVersionController,
    aiEditResumeController,
    tailorResumeWithJobController
}
