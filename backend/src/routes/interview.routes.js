const express = require("express")
const authMiddleware = require("../middlewares/auth.middleware")
const interviewController = require("../controllers/interview.controller")
const resumeEditorController = require("../controllers/resumeEditor.controller")
const upload = require("../middlewares/file.middleware")

const interviewRouter = express.Router()



/**
 * @route POST /api/interview/
 * @description generate new interview report on the basis of user self description,resume pdf and job description.
 * @access private
 */
interviewRouter.post("/", authMiddleware.authUser, upload.single("resume"), interviewController.generateInterViewReportController)

/**
 * @route GET /api/interview/report/:interviewId
 * @description get interview report by interviewId.
 * @access private
 */
interviewRouter.get("/report/:interviewId", authMiddleware.authUser, interviewController.getInterviewReportByIdController)


/**
 * @route GET /api/interview/
 * @description get all interview reports of logged in user.
 * @access private
 */
interviewRouter.get("/", authMiddleware.authUser, interviewController.getAllInterviewReportsController)


/**
 * @route POST /api/interview/keywords/:interviewReportId
 * @description analyze or retrieve cached job-specific keyword evidence and alignment score for an owned report.
 * @access private
 */
interviewRouter.post("/keywords/:interviewReportId", authMiddleware.authUser, interviewController.analyzeReportKeywordsController)

/**
 * @route POST /api/interview/resume/preview/:interviewReportId
 * @description generate or retrieve cached structured tailored resume preview and ATS validation.
 * @access private
 */
interviewRouter.post("/resume/preview/:interviewReportId", authMiddleware.authUser, interviewController.previewTailoredResumeController)

/**
 * @route POST /api/interview/resume/pdf/:interviewReportId
 * @description generate validated 1-page ATS resume pdf based on user profile and job description.
 * @access private
 */
interviewRouter.post("/resume/pdf/:interviewReportId", authMiddleware.authUser, interviewController.generateResumePdfController)

/**
 * @route GET /api/interview/resume/editor/:interviewReportId
 * @description fetch editable resume workspace document, style settings, and version history.
 * @access private
 */
interviewRouter.get("/resume/editor/:interviewReportId", authMiddleware.authUser, resumeEditorController.getResumeEditorStateController)

/**
 * @route PUT /api/interview/resume/editor/:interviewReportId
 * @description autosave or snapshot resume edits and presentation settings.
 * @access private
 */
interviewRouter.put("/resume/editor/:interviewReportId", authMiddleware.authUser, resumeEditorController.saveResumeEditorStateController)

/**
 * @route POST /api/interview/resume/restore/:interviewReportId
 * @description restore a saved resume snapshot version.
 * @access private
 */
interviewRouter.post("/resume/restore/:interviewReportId", authMiddleware.authUser, resumeEditorController.restoreResumeVersionController)

/**
 * @route POST /api/interview/resume/ai-edit/:interviewReportId
 * @description generate localized AI edit alternatives for a selected resume text or entry.
 * @access private
 */
interviewRouter.post("/resume/ai-edit/:interviewReportId", authMiddleware.authUser, resumeEditorController.aiEditResumeController)

/**
 * @route POST /api/interview/resume/tailor-job/:interviewReportId
 * @description extract public job URL or analyze pasted JD text and generate evidence-based resume tailoring suggestions.
 * @access private
 */
interviewRouter.post("/resume/tailor-job/:interviewReportId", authMiddleware.authUser, resumeEditorController.tailorResumeWithJobController)



module.exports = interviewRouter