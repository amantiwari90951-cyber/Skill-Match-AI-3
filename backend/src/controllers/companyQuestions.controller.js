const crypto = require("crypto")
const companyModel = require("../models/company.model")
const questionSourceModel = require("../models/questionSource.model")
const interviewQuestionModel = require("../models/interviewQuestion.model")
const userQuestionProgressModel = require("../models/userQuestionProgress.model")
const {
    validateSafePublicUrl,
    extractArticleTextFromUrl,
    checkPublicUrlAvailability,
    JobUrlExtractionError
} = require("../services/jobUrlExtractor")
const {
    PROVENANCE_LABELS,
    extractCandidateQuestionsFromArticle
} = require("../services/companyAi.service")
const { AiServiceError } = require("../services/aiProvider")

const DIFFICULTY_RANK = { Easy: 1, Medium: 2, Hard: 3 }
const VALID_PROGRESS_STATUSES = ["Not Started", "Learning", "Practiced", "Mastered"]

function escapeRegex(text) {
    return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function normalizeTitle(title) {
    return String(title || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
}

function createUniqueQuestionId(companySlug, title) {
    const slugPart = String(title || "question")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 32) || "question"
    const suffix = crypto.randomBytes(3).toString("hex")
    return `${companySlug || "custom"}-${slugPart}-${suffix}`
}

function serializeSource(sourceDoc) {
    if (!sourceDoc) return null
    const src = typeof sourceDoc.toObject === "function" ? sourceDoc.toObject() : sourceDoc
    return {
        _id: src._id,
        sourceTitle: src.sourceTitle,
        sourceUrl: src.sourceUrl,
        domain: src.domain,
        publisher: src.publisher,
        author: src.author || null,
        publicationDate: src.publicationDate || null,
        interviewDate: src.interviewDate || null,
        accessedAt: src.accessedAt,
        lastVerifiedAt: src.lastVerifiedAt,
        sourceType: src.sourceType,
        sourceCredibility: src.sourceCredibility,
        availabilityStatus: src.availabilityStatus,
        extractionStatus: src.extractionStatus
    }
}

function serializeQuestion(doc, progressRecord, companyNameMap = {}) {
    const q = typeof doc.toObject === "function" ? doc.toObject() : doc
    const sources = Array.isArray(q.sourceIds)
        ? q.sourceIds.filter((s) => s && typeof s === "object" && s.sourceUrl).map(serializeSource)
        : []

    return {
        _id: q._id,
        questionId: q.questionId,
        companySlugs: q.companySlugs || [],
        companyNames: (q.companySlugs || []).map((slug) => companyNameMap[slug] || slug),
        questionTitle: q.questionTitle,
        normalizedTitle: q.normalizedTitle,
        questionText: q.questionText,
        shortAnswer: q.shortAnswer,
        detailedExplanation: q.detailedExplanation,
        solutionApproach: q.solutionApproach || [],
        example: q.example || "",
        programmingSolutions: q.programmingSolutions || {},
        sqlSnippet: q.sqlSnippet || "",
        timeComplexity: q.timeComplexity || "",
        spaceComplexity: q.spaceComplexity || "",
        edgeCases: q.edgeCases || [],
        answerFramework: q.answerFramework || null,
        followUpQuestions: q.followUpQuestions || [],
        role: q.role,
        hiringTrack: q.hiringTrack || "",
        experienceLevel: q.experienceLevel,
        interviewRound: q.interviewRound,
        topics: q.topics || [],
        difficulty: q.difficulty,
        questionType: q.questionType,
        provenanceType: q.provenanceType,
        provenanceLabel: q.provenanceLabel || PROVENANCE_LABELS[q.provenanceType] || q.provenanceType,
        answerOrigin: q.answerOrigin || "Skill Match AI educational explanation",
        verificationStatus: q.verificationStatus,
        verifiedAt: q.verifiedAt,
        sources,
        userProgress: progressRecord
            ? {
                isBookmarked: Boolean(progressRecord.isBookmarked),
                preparationStatus: progressRecord.preparationStatus || "Not Started",
                confidenceRating: progressRecord.confidenceRating || null,
                lastPracticedAt: progressRecord.lastPracticedAt || null,
                practiceCount: progressRecord.practiceCount || 0
            }
            : {
                isBookmarked: false,
                preparationStatus: "Not Started",
                confidenceRating: null,
                lastPracticedAt: null,
                practiceCount: 0
            }
    }
}

async function getUserProgressMap(userId, questionIds = null) {
    if (!userId) return new Map()
    const query = { userId }
    if (Array.isArray(questionIds) && questionIds.length > 0) {
        query.questionId = { $in: questionIds }
    }
    const records = await userQuestionProgressModel.find(query).lean()
    const map = new Map()
    for (const rec of records) {
        map.set(rec.questionId, rec)
    }
    return map
}

async function getCompanyNameMap() {
    const companies = await companyModel.find({ isActive: true }).select("slug name").lean()
    const map = {}
    for (const c of companies) {
        map[c.slug] = c.name
    }
    return map
}

/**
 * GET /api/company-questions/companies
 */
async function listCompaniesController(req, res) {
    try {
        const [companies, approvedQuestions] = await Promise.all([
            companyModel.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean(),
            interviewQuestionModel
                .find({ verificationStatus: "approved" })
                .select("questionId companySlugs provenanceType interviewRound difficulty")
                .lean()
        ])

        const userProgressMap = req.user ? await getUserProgressMap(req.user.id) : new Map()

        const statsBySlug = {}
        for (const c of companies) {
            statsBySlug[c.slug] = {
                totalQuestions: 0,
                candidateReportedCount: 0,
                officialResourceCount: 0,
                editorialCollectionCount: 0,
                practicedCount: 0,
                masteredCount: 0,
                bookmarkedCount: 0
            }
        }

        for (const q of approvedQuestions) {
            const prog = userProgressMap.get(q.questionId)
            for (const slug of q.companySlugs || []) {
                const stats = statsBySlug[slug]
                if (!stats) continue
                stats.totalQuestions += 1
                if (q.provenanceType === "candidate_reported") stats.candidateReportedCount += 1
                if (q.provenanceType === "official_resource") stats.officialResourceCount += 1
                if (q.provenanceType === "editorial_collection") stats.editorialCollectionCount += 1
                if (prog?.isBookmarked) stats.bookmarkedCount += 1
                if (prog?.preparationStatus === "Practiced" || prog?.preparationStatus === "Mastered") {
                    stats.practicedCount += 1
                }
                if (prog?.preparationStatus === "Mastered") stats.masteredCount += 1
            }
        }

        const enriched = companies.map((company) => ({
            ...company,
            stats: statsBySlug[company.slug] || {
                totalQuestions: 0,
                candidateReportedCount: 0,
                officialResourceCount: 0,
                editorialCollectionCount: 0,
                practicedCount: 0,
                masteredCount: 0,
                bookmarkedCount: 0
            }
        }))

        return res.status(200).json({
            companies: enriched,
            globalTech: enriched.filter((c) => c.category === "global_tech"),
            indiaCampus: enriched.filter((c) => c.category === "india_campus"),
            totalApprovedQuestions: approvedQuestions.length
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to load companies." })
    }
}

/**
 * GET /api/company-questions/questions
 */
async function listQuestionsController(req, res) {
    try {
        const {
            companies = "",
            search = "",
            role = "",
            hiringTrack = "",
            experienceLevel = "",
            round = "",
            topic = "",
            difficulty = "",
            provenance = "",
            bookmarked = "",
            status = "",
            sort = "newest",
            page = "1",
            limit = "12"
        } = req.query

        const selectedSlugs = String(companies || "")
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)

        const baseMatch = { verificationStatus: "approved" }
        if (selectedSlugs.length > 0) {
            baseMatch.companySlugs = { $in: selectedSlugs }
        }

        const [selectedCompanyProfiles, companyNameMap, facetDocs] = await Promise.all([
            selectedSlugs.length > 0
                ? companyModel.find({ slug: { $in: selectedSlugs }, isActive: true }).sort({ displayOrder: 1 }).lean()
                : Promise.resolve([]),
            getCompanyNameMap(),
            interviewQuestionModel
                .find(baseMatch)
                .select("role hiringTrack experienceLevel interviewRound topics difficulty provenanceType")
                .lean()
        ])

        const facetRoles = new Set()
        const facetTracks = new Set()
        const facetLevels = new Set()
        const facetRounds = new Set()
        const facetTopics = new Set()
        const facetDifficulties = new Set()
        const facetProvenance = new Set()

        for (const doc of facetDocs) {
            if (doc.role) facetRoles.add(doc.role)
            if (doc.hiringTrack) facetTracks.add(doc.hiringTrack)
            if (doc.experienceLevel) facetLevels.add(doc.experienceLevel)
            if (doc.interviewRound) facetRounds.add(doc.interviewRound)
            if (doc.difficulty) facetDifficulties.add(doc.difficulty)
            if (doc.provenanceType) facetProvenance.add(doc.provenanceType)
            for (const t of doc.topics || []) {
                if (t) facetTopics.add(t)
            }
        }

        for (const cp of selectedCompanyProfiles) {
            for (const track of cp.hiringTracks || []) {
                if (track) facetTracks.add(track)
            }
        }

        const queryFilter = { ...baseMatch }

        if (search && String(search).trim()) {
            const rx = new RegExp(escapeRegex(String(search).trim()), "i")
            queryFilter.$or = [
                { questionTitle: rx },
                { questionText: rx },
                { topics: rx },
                { role: rx },
                { hiringTrack: rx },
                { interviewRound: rx }
            ]
        }

        if (role) queryFilter.role = role
        if (hiringTrack) queryFilter.hiringTrack = hiringTrack
        if (experienceLevel) queryFilter.experienceLevel = experienceLevel
        if (round) queryFilter.interviewRound = round
        if (topic) queryFilter.topics = topic
        if (difficulty) queryFilter.difficulty = difficulty
        if (provenance) queryFilter.provenanceType = provenance

        const wantsBookmarkedOnly = String(bookmarked).toLowerCase() === "true"
        const requestedStatus = VALID_PROGRESS_STATUSES.includes(status) ? status : ""

        const userProgressMap = req.user ? await getUserProgressMap(req.user.id) : new Map()

        if (wantsBookmarkedOnly && !req.user) {
            return res.status(200).json({
                questions: [],
                pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
                selectedCompanies: selectedCompanyProfiles,
                requiresAuthForBookmarks: true,
                facets: {
                    roles: Array.from(facetRoles).sort(),
                    hiringTracks: Array.from(facetTracks).sort(),
                    experienceLevels: Array.from(facetLevels),
                    rounds: Array.from(facetRounds).sort(),
                    topics: Array.from(facetTopics).sort(),
                    difficulties: ["Easy", "Medium", "Hard"].filter((d) => facetDifficulties.has(d)),
                    provenanceTypes: Array.from(facetProvenance)
                }
            })
        }

        const rawMatches = await interviewQuestionModel
            .find(queryFilter)
            .populate("sourceIds")
            .sort({ verifiedAt: -1, createdAt: -1 })
            .lean()

        let filteredMatches = rawMatches
        if (wantsBookmarkedOnly) {
            filteredMatches = filteredMatches.filter((q) => userProgressMap.get(q.questionId)?.isBookmarked)
        }
        if (requestedStatus) {
            filteredMatches = filteredMatches.filter((q) => {
                const current = userProgressMap.get(q.questionId)?.preparationStatus || "Not Started"
                return current === requestedStatus
            })
        }

        filteredMatches.sort((a, b) => {
            if (sort === "difficulty_asc") {
                return (DIFFICULTY_RANK[a.difficulty] || 9) - (DIFFICULTY_RANK[b.difficulty] || 9)
            }
            if (sort === "difficulty_desc") {
                return (DIFFICULTY_RANK[b.difficulty] || 0) - (DIFFICULTY_RANK[a.difficulty] || 0)
            }
            if (sort === "title_asc") {
                return String(a.questionTitle).localeCompare(String(b.questionTitle))
            }
            if (sort === "bookmarked_first") {
                const ba = userProgressMap.get(a.questionId)?.isBookmarked ? 1 : 0
                const bb = userProgressMap.get(b.questionId)?.isBookmarked ? 1 : 0
                if (bb !== ba) return bb - ba
            }
            return new Date(b.verifiedAt || b.createdAt || 0) - new Date(a.verifiedAt || a.createdAt || 0)
        })

        const numericPage = Math.max(1, Number.parseInt(page, 10) || 1)
        const numericLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12))
        const total = filteredMatches.length
        const totalPages = Math.max(1, Math.ceil(total / numericLimit))
        const safePage = Math.min(numericPage, totalPages)
        const startIdx = (safePage - 1) * numericLimit
        const paged = filteredMatches.slice(startIdx, startIdx + numericLimit)

        return res.status(200).json({
            questions: paged.map((q) => serializeQuestion(q, userProgressMap.get(q.questionId), companyNameMap)),
            pagination: {
                page: safePage,
                limit: numericLimit,
                total,
                totalPages
            },
            selectedCompanies: selectedCompanyProfiles,
            facets: {
                roles: Array.from(facetRoles).sort(),
                hiringTracks: Array.from(facetTracks).sort(),
                experienceLevels: Array.from(facetLevels),
                rounds: Array.from(facetRounds).sort(),
                topics: Array.from(facetTopics).sort(),
                difficulties: ["Easy", "Medium", "Hard"].filter((d) => facetDifficulties.has(d)),
                provenanceTypes: Array.from(facetProvenance)
            }
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to load interview questions." })
    }
}

/**
 * GET /api/company-questions/questions/:questionId
 */
async function getQuestionDetailController(req, res) {
    try {
        const { questionId } = req.params
        const doc = await interviewQuestionModel
            .findOne({ questionId })
            .populate("sourceIds")
            .lean()

        if (!doc) {
            return res.status(404).json({ message: "Interview question not found." })
        }

        if (doc.verificationStatus !== "approved" && req.user?.role !== "admin") {
            return res.status(404).json({ message: "Interview question is not available." })
        }

        const [companyNameMap, progressMap] = await Promise.all([
            getCompanyNameMap(),
            req.user ? getUserProgressMap(req.user.id, [doc.questionId]) : Promise.resolve(new Map())
        ])

        return res.status(200).json({
            question: serializeQuestion(doc, progressMap.get(doc.questionId), companyNameMap)
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to load question details." })
    }
}

/**
 * POST/DELETE/PATCH /api/company-questions/questions/:questionId/bookmark
 */
async function updateBookmarkController(req, res) {
    try {
        const { questionId } = req.params
        const doc = await interviewQuestionModel
            .findOne({ questionId, verificationStatus: "approved" })
            .select("questionId companySlugs")
            .lean()

        if (!doc) {
            return res.status(404).json({ message: "Interview question not found." })
        }

        let targetBookmarked = true
        if (req.method === "DELETE") {
            targetBookmarked = false
        } else if (typeof req.body?.isBookmarked === "boolean") {
            targetBookmarked = req.body.isBookmarked
        }

        const updated = await userQuestionProgressModel.findOneAndUpdate(
            { userId: req.user.id, questionId: doc.questionId },
            {
                $set: {
                    isBookmarked: targetBookmarked,
                    companySlugs: doc.companySlugs || []
                },
                $setOnInsert: {
                    preparationStatus: "Not Started"
                }
            },
            { upsert: true, returnDocument: "after" }
        ).lean()

        return res.status(200).json({
            questionId: doc.questionId,
            userProgress: {
                isBookmarked: Boolean(updated.isBookmarked),
                preparationStatus: updated.preparationStatus,
                confidenceRating: updated.confidenceRating || null,
                lastPracticedAt: updated.lastPracticedAt || null,
                practiceCount: updated.practiceCount || 0
            }
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to update bookmark." })
    }
}

/**
 * PATCH /api/company-questions/questions/:questionId/progress
 */
async function updateQuestionProgressController(req, res) {
    try {
        const { questionId } = req.params
        const { preparationStatus, confidenceRating, markPracticed } = req.body || {}

        if (preparationStatus && !VALID_PROGRESS_STATUSES.includes(preparationStatus)) {
            return res.status(400).json({
                message: `Invalid preparation status. Expected one of: ${VALID_PROGRESS_STATUSES.join(", ")}.`
            })
        }

        if (confidenceRating !== undefined && confidenceRating !== null) {
            const num = Number(confidenceRating)
            if (!Number.isFinite(num) || num < 1 || num > 5) {
                return res.status(400).json({ message: "Confidence rating must be between 1 and 5." })
            }
        }

        const doc = await interviewQuestionModel
            .findOne({ questionId, verificationStatus: "approved" })
            .select("questionId companySlugs")
            .lean()

        if (!doc) {
            return res.status(404).json({ message: "Interview question not found." })
        }

        const setFields = {
            companySlugs: doc.companySlugs || []
        }
        if (preparationStatus) {
            setFields.preparationStatus = preparationStatus
            if (preparationStatus === "Practiced" || preparationStatus === "Mastered") {
                setFields.lastPracticedAt = new Date()
            }
        }
        if (confidenceRating !== undefined) {
            setFields.confidenceRating = confidenceRating === null ? null : Number(confidenceRating)
        }
        if (markPracticed) {
            setFields.lastPracticedAt = new Date()
        }

        const updateOp = { $set: setFields }
        if (markPracticed || preparationStatus === "Practiced" || preparationStatus === "Mastered") {
            updateOp.$inc = { practiceCount: 1 }
        }

        const updated = await userQuestionProgressModel.findOneAndUpdate(
            { userId: req.user.id, questionId: doc.questionId },
            updateOp,
            { upsert: true, returnDocument: "after" }
        ).lean()

        return res.status(200).json({
            questionId: doc.questionId,
            userProgress: {
                isBookmarked: Boolean(updated.isBookmarked),
                preparationStatus: updated.preparationStatus,
                confidenceRating: updated.confidenceRating || null,
                lastPracticedAt: updated.lastPracticedAt || null,
                practiceCount: updated.practiceCount || 0
            }
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to save study progress." })
    }
}

/**
 * GET /api/company-questions/me/progress
 */
async function getMyProgressSummaryController(req, res) {
    try {
        const [companies, approvedQuestions, progressRecords] = await Promise.all([
            companyModel.find({ isActive: true }).sort({ displayOrder: 1 }).select("slug name category").lean(),
            interviewQuestionModel.find({ verificationStatus: "approved" }).select("questionId companySlugs").lean(),
            userQuestionProgressModel.find({ userId: req.user.id }).lean()
        ])

        const progressByQid = new Map(progressRecords.map((r) => [r.questionId, r]))
        const summary = {
            totalQuestions: approvedQuestions.length,
            bookmarkedCount: 0,
            learningCount: 0,
            practicedCount: 0,
            masteredCount: 0,
            byCompany: {}
        }

        for (const c of companies) {
            summary.byCompany[c.slug] = {
                name: c.name,
                category: c.category,
                totalQuestions: 0,
                bookmarkedCount: 0,
                learningCount: 0,
                practicedCount: 0,
                masteredCount: 0
            }
        }

        for (const q of approvedQuestions) {
            const prog = progressByQid.get(q.questionId)
            const status = prog?.preparationStatus || "Not Started"
            if (prog?.isBookmarked) summary.bookmarkedCount += 1
            if (status === "Learning") summary.learningCount += 1
            if (status === "Practiced") summary.practicedCount += 1
            if (status === "Mastered") summary.masteredCount += 1

            for (const slug of q.companySlugs || []) {
                const bucket = summary.byCompany[slug]
                if (!bucket) continue
                bucket.totalQuestions += 1
                if (prog?.isBookmarked) bucket.bookmarkedCount += 1
                if (status === "Learning") bucket.learningCount += 1
                if (status === "Practiced") bucket.practicedCount += 1
                if (status === "Mastered") bucket.masteredCount += 1
            }
        }

        return res.status(200).json({ summary })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to load study summary." })
    }
}

/**
 * GET /api/company-questions/admin/overview
 */
async function adminOverviewController(req, res) {
    try {
        const statusFilter = req.query.status || "all"
        const questionQuery = statusFilter === "all" ? {} : { verificationStatus: statusFilter }

        const [companies, sources, questions, allNormalized] = await Promise.all([
            companyModel.find({ isActive: true }).sort({ displayOrder: 1 }).lean(),
            questionSourceModel.find({}).sort({ updatedAt: -1 }).lean(),
            interviewQuestionModel
                .find(questionQuery)
                .populate("sourceIds")
                .sort({ updatedAt: -1 })
                .lean(),
            interviewQuestionModel.find({ verificationStatus: { $in: ["approved", "pending_review"] } }).select("questionId normalizedTitle verificationStatus").lean()
        ])

        const companyNameMap = {}
        for (const c of companies) companyNameMap[c.slug] = c.name

        const titleCounts = {}
        let pendingReviewCount = 0
        for (const item of allNormalized) {
            if (item.verificationStatus === "pending_review") pendingReviewCount += 1
            if (!item.normalizedTitle) continue
            titleCounts[item.normalizedTitle] = (titleCounts[item.normalizedTitle] || 0) + 1
        }

        return res.status(200).json({
            companies,
            sources: sources.map(serializeSource),
            questions: questions.map((q) => ({
                ...serializeQuestion(q, null, companyNameMap),
                hasPotentialDuplicate: (titleCounts[q.normalizedTitle] || 0) > 1
            })),
            counts: {
                pendingReview: pendingReviewCount
            }
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to load curation queue." })
    }
}

/**
 * POST /api/company-questions/admin/sources
 */
async function adminCreateSourceController(req, res) {
    try {
        const {
            sourceTitle,
            sourceUrl,
            publisher,
            author,
            publicationDate,
            interviewDate,
            sourceType = "candidate_reported",
            companySlugs = [],
            notes = "",
            fetchNow = false
        } = req.body || {}

        if (!sourceUrl || !String(sourceUrl).trim()) {
            return res.status(400).json({ message: "A valid public sourceUrl is required." })
        }

        const validSourceTypes = Object.keys(PROVENANCE_LABELS)
        if (!validSourceTypes.includes(sourceType)) {
            return res.status(400).json({ message: `Invalid sourceType. Allowed: ${validSourceTypes.join(", ")}.` })
        }

        const safeUrl = await validateSafePublicUrl(sourceUrl)
        const parsedUrl = new URL(safeUrl)
        const domain = parsedUrl.hostname.replace(/^www\./i, "")

        let extractedPreview = null
        let extractionStatus = "manual"
        let availabilityStatus = "unknown"

        if (fetchNow) {
            try {
                extractedPreview = await extractArticleTextFromUrl(safeUrl)
                extractionStatus = "extracted"
                availabilityStatus = "available"
            } catch (extractErr) {
                extractionStatus = extractErr instanceof JobUrlExtractionError && extractErr.code === "SITE_ACCESS_BLOCKED"
                    ? "blocked"
                    : "failed"
                availabilityStatus = extractionStatus === "blocked" ? "blocked" : "unknown"
            }
        }

        const finalTitle = String(sourceTitle || extractedPreview?.title || `${domain} Interview Source`).trim()
        const finalPublisher = String(publisher || domain).trim()
        const cleanSlugs = Array.isArray(companySlugs)
            ? companySlugs.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
            : []

        const saved = await questionSourceModel.findOneAndUpdate(
            { sourceUrl: safeUrl },
            {
                $set: {
                    sourceTitle: finalTitle,
                    sourceUrl: safeUrl,
                    domain,
                    publisher: finalPublisher,
                    author: author ? String(author).trim() : undefined,
                    publicationDate: publicationDate ? String(publicationDate).trim() : undefined,
                    interviewDate: interviewDate ? String(interviewDate).trim() : undefined,
                    sourceType,
                    companySlugs: cleanSlugs,
                    extractionStatus,
                    availabilityStatus,
                    lastVerifiedAt: new Date(),
                    notes: String(notes || "").trim(),
                    submittedBy: req.user.id
                }
            },
            { upsert: true, returnDocument: "after" }
        )

        return res.status(201).json({
            source: serializeSource(saved),
            extractedText: extractedPreview?.extractedText || ""
        })
    } catch (error) {
        if (error instanceof JobUrlExtractionError) {
            return res.status(error.statusCode || 400).json({ message: error.message, code: error.code })
        }
        return res.status(500).json({ message: error.message || "Failed to register interview source." })
    }
}

/**
 * POST /api/company-questions/admin/sources/:sourceId/ingest
 */
async function adminIngestSourceController(req, res) {
    try {
        const { sourceId } = req.params
        const { companySlug, pastedText = "", modelId } = req.body || {}

        const source = await questionSourceModel.findById(sourceId)
        if (!source) {
            return res.status(404).json({ message: "Source record not found." })
        }

        const targetSlug = String(companySlug || source.companySlugs?.[0] || "").trim().toLowerCase()
        const company = await companyModel.findOne({ slug: targetSlug, isActive: true }).lean()
        if (!company) {
            return res.status(400).json({ message: "Specify a valid active companySlug from the 8 supported companies." })
        }

        let articleText = String(pastedText || "").trim()
        if (!articleText) {
            const fetched = await extractArticleTextFromUrl(source.sourceUrl)
            articleText = fetched.extractedText
            source.extractionStatus = "extracted"
            source.availabilityStatus = "available"
            source.lastVerifiedAt = new Date()
            await source.save()
        }

        const { proposedQuestions, modelUsed } = await extractCandidateQuestionsFromArticle({
            companyName: company.name,
            sourceUrl: source.sourceUrl,
            sourceTitle: source.sourceTitle,
            articleText,
            provenanceType: source.sourceType,
            modelId
        })

        const existingDocs = await interviewQuestionModel
            .find({ companySlugs: company.slug })
            .select("questionId normalizedTitle questionTitle")
            .lean()
        const existingNormSet = new Set(existingDocs.map((d) => d.normalizedTitle))

        const createdQuestions = []
        for (const item of proposedQuestions) {
            const norm = normalizeTitle(item.questionTitle)
            const duplicateWarning = existingNormSet.has(norm)
            const qDoc = await interviewQuestionModel.create({
                questionId: createUniqueQuestionId(company.slug, item.questionTitle),
                companyIds: [company._id],
                companySlugs: [company.slug],
                questionTitle: item.questionTitle,
                normalizedTitle: norm,
                questionText: item.questionText,
                shortAnswer: item.shortAnswer,
                detailedExplanation: item.detailedExplanation,
                solutionApproach: item.solutionApproach || [],
                example: item.example || "",
                programmingSolutions: item.programmingSolutions || {},
                sqlSnippet: item.sqlSnippet || "",
                timeComplexity: item.timeComplexity || "",
                spaceComplexity: item.spaceComplexity || "",
                edgeCases: item.edgeCases || [],
                answerFramework: item.answerFramework || undefined,
                followUpQuestions: item.followUpQuestions || [],
                role: item.role || "Software Engineer",
                hiringTrack: item.hiringTrack || "",
                experienceLevel: item.experienceLevel || "Fresher / New Graduate",
                interviewRound: item.interviewRound || "Technical Interview",
                topics: item.topics?.length ? item.topics : ["Interview Prep"],
                difficulty: item.difficulty || "Medium",
                questionType: item.questionType || "coding",
                provenanceType: source.sourceType,
                provenanceLabel: PROVENANCE_LABELS[source.sourceType] || "Editorial question collection",
                answerOrigin: "Skill Match AI educational explanation",
                sourceIds: [source._id],
                verificationStatus: "pending_review",
                verifiedAt: new Date(),
                reviewedBy: req.user.id
            })
            createdQuestions.push({
                ...qDoc.toObject(),
                duplicateWarning
            })
        }

        return res.status(201).json({
            createdCount: createdQuestions.length,
            modelUsed,
            questions: createdQuestions
        })
    } catch (error) {
        if (error instanceof JobUrlExtractionError || error instanceof AiServiceError) {
            return res.status(error.statusCode || 422).json({ message: error.message })
        }
        return res.status(500).json({ message: error.message || "Failed to extract questions from source." })
    }
}

/**
 * POST /api/company-questions/admin/sources/:sourceId/refresh
 */
async function adminRefreshSourceAvailabilityController(req, res) {
    try {
        const source = await questionSourceModel.findById(req.params.sourceId)
        if (!source) {
            return res.status(404).json({ message: "Source record not found." })
        }
        const statusInfo = await checkPublicUrlAvailability(source.sourceUrl)
        source.availabilityStatus = statusInfo.availabilityStatus
        source.lastVerifiedAt = new Date()
        await source.save()

        return res.status(200).json({
            source: serializeSource(source),
            checkResult: statusInfo
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to verify source availability." })
    }
}

/**
 * PATCH /api/company-questions/admin/questions/:questionId
 */
async function adminUpdateQuestionController(req, res) {
    try {
        const { questionId } = req.params
        const doc = await interviewQuestionModel.findOne({ questionId })
        if (!doc) {
            return res.status(404).json({ message: "Question not found." })
        }

        const editableFields = [
            "questionTitle",
            "questionText",
            "shortAnswer",
            "detailedExplanation",
            "solutionApproach",
            "example",
            "sqlSnippet",
            "timeComplexity",
            "spaceComplexity",
            "edgeCases",
            "followUpQuestions",
            "role",
            "hiringTrack",
            "experienceLevel",
            "interviewRound",
            "topics",
            "difficulty",
            "questionType",
            "provenanceType",
            "verificationStatus"
        ]

        for (const field of editableFields) {
            if (req.body?.[field] !== undefined) {
                doc[field] = req.body[field]
            }
        }

        doc.normalizedTitle = normalizeTitle(doc.questionTitle)
        doc.provenanceLabel = PROVENANCE_LABELS[doc.provenanceType] || doc.provenanceLabel
        doc.reviewedBy = req.user.id
        doc.verifiedAt = new Date()

        await doc.save()
        const populated = await interviewQuestionModel.findById(doc._id).populate("sourceIds").lean()
        const companyNameMap = await getCompanyNameMap()

        return res.status(200).json({
            question: serializeQuestion(populated, null, companyNameMap)
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to update question." })
    }
}

async function adminSetQuestionStatusController(req, res, targetStatus) {
    try {
        const doc = await interviewQuestionModel.findOneAndUpdate(
            { questionId: req.params.questionId },
            {
                $set: {
                    verificationStatus: targetStatus,
                    verifiedAt: new Date(),
                    reviewedBy: req.user.id
                }
            },
            { returnDocument: "after" }
        ).populate("sourceIds").lean()

        if (!doc) {
            return res.status(404).json({ message: "Question not found." })
        }

        const companyNameMap = await getCompanyNameMap()
        return res.status(200).json({
            question: serializeQuestion(doc, null, companyNameMap)
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Failed to update moderation status." })
    }
}

module.exports = {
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
    adminApproveQuestionController: (req, res) => adminSetQuestionStatusController(req, res, "approved"),
    adminRejectQuestionController: (req, res) => adminSetQuestionStatusController(req, res, "rejected"),
    adminArchiveQuestionController: (req, res) => adminSetQuestionStatusController(req, res, "archived")
}
