const express = require("express")
const { authUser, optionalAuthUser, authAdmin } = require("../middlewares/auth.middleware")
const {
    listCompaniesController,
    listQuestionsController,
    getQuestionDetailController,
    updateBookmarkController,
    updateQuestionProgressController,
    getMyProgressSummaryController,
    adminOverviewController,
    adminCreateSourceController,
    adminIngestSourceController,
    adminRefreshSourceAvailabilityController,
    adminUpdateQuestionController,
    adminApproveQuestionController,
    adminRejectQuestionController,
    adminArchiveQuestionController
} = require("../controllers/companyQuestions.controller")

const companyQuestionsRouter = express.Router()

// Public / optional-auth company question bank routes
companyQuestionsRouter.get("/companies", optionalAuthUser, listCompaniesController)
companyQuestionsRouter.get("/questions", optionalAuthUser, listQuestionsController)
companyQuestionsRouter.get("/questions/:questionId", optionalAuthUser, getQuestionDetailController)

// Authenticated student routes (bookmarks, study status)
companyQuestionsRouter.get("/me/progress", authUser, getMyProgressSummaryController)
companyQuestionsRouter.post("/questions/:questionId/bookmark", authUser, updateBookmarkController)
companyQuestionsRouter.patch("/questions/:questionId/bookmark", authUser, updateBookmarkController)
companyQuestionsRouter.delete("/questions/:questionId/bookmark", authUser, updateBookmarkController)
companyQuestionsRouter.patch("/questions/:questionId/progress", authUser, updateQuestionProgressController)

// Admin-only curation & source governance routes
companyQuestionsRouter.get("/admin/overview", authUser, authAdmin, adminOverviewController)
companyQuestionsRouter.post("/admin/sources", authUser, authAdmin, adminCreateSourceController)
companyQuestionsRouter.post("/admin/sources/:sourceId/ingest", authUser, authAdmin, adminIngestSourceController)
companyQuestionsRouter.post("/admin/sources/:sourceId/refresh", authUser, authAdmin, adminRefreshSourceAvailabilityController)
companyQuestionsRouter.patch("/admin/questions/:questionId", authUser, authAdmin, adminUpdateQuestionController)
companyQuestionsRouter.post("/admin/questions/:questionId/approve", authUser, authAdmin, adminApproveQuestionController)
companyQuestionsRouter.post("/admin/questions/:questionId/reject", authUser, authAdmin, adminRejectQuestionController)
companyQuestionsRouter.post("/admin/questions/:questionId/archive", authUser, authAdmin, adminArchiveQuestionController)

module.exports = companyQuestionsRouter
