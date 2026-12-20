const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")
const crypto = require("crypto")

const ALLOWED_FONT_FAMILIES = [
    "Calibri",
    "Arial",
    "Georgia",
    "Helvetica",
    "Times New Roman"
]

const RESUME_SECTION_KEYS = [
    "summary",
    "skills",
    "experience",
    "projects",
    "education",
    "certifications"
]

const DEFAULT_SECTION_TITLES = Object.freeze({
    summary: "Professional Summary",
    skills: "Technical Skills",
    experience: "Work Experience",
    projects: "Projects",
    education: "Education",
    certifications: "Certifications"
})

const DEFAULT_RESUME_STYLE = Object.freeze({
    fontFamily: "Calibri",
    bodyFontPt: 10,
    headingScale: "standard",
    lineHeight: 1.35,
    sectionSpacing: "standard",
    marginPreset: "standard",
    headingEmphasis: "uppercase_bold",
    dividerStyle: "rule",
    headerAlignment: "center",
    enforceOnePage: true
})

const resumeStyleSchema = z.object({
    fontFamily: z.enum(ALLOWED_FONT_FAMILIES).default(DEFAULT_RESUME_STYLE.fontFamily),
    bodyFontPt: z.number().min(9).max(11).default(DEFAULT_RESUME_STYLE.bodyFontPt),
    headingScale: z.enum(["compact", "standard", "prominent"]).default(DEFAULT_RESUME_STYLE.headingScale),
    lineHeight: z.number().min(1.15).max(1.5).default(DEFAULT_RESUME_STYLE.lineHeight),
    sectionSpacing: z.enum(["compact", "standard", "spacious"]).default(DEFAULT_RESUME_STYLE.sectionSpacing),
    marginPreset: z.enum(["narrow", "standard", "wide"]).default(DEFAULT_RESUME_STYLE.marginPreset),
    headingEmphasis: z.enum(["uppercase_bold", "titlecase_bold"]).default(DEFAULT_RESUME_STYLE.headingEmphasis),
    dividerStyle: z.enum(["rule", "subtle", "none"]).default(DEFAULT_RESUME_STYLE.dividerStyle),
    headerAlignment: z.enum(["center", "left"]).default(DEFAULT_RESUME_STYLE.headerAlignment),
    enforceOnePage: z.boolean().default(DEFAULT_RESUME_STYLE.enforceOnePage)
})

const tailoredResumeSchema = z.object({
    jobAnalysis: z.object({
        jobTitle: z.string().min(1),
        companyName: z.string().optional(),
        experienceLevel: z.string().optional(),
        criticalRequirements: z.array(z.string()).default([]),
        preferredRequirements: z.array(z.string()).default([]),
        technicalKeywords: z.array(z.string()).default([]),
        responsibilities: z.array(z.string()).default([]),
        softSkills: z.array(z.string()).default([])
    }).default({ jobTitle: "Software Engineer" }),

    candidate: z.object({
        fullName: z.string().min(1),
        headline: z.string().min(1),
        location: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
        linkedin: z.string().optional(),
        github: z.string().optional(),
        portfolio: z.string().optional()
    }),

    professionalSummary: z.string().min(1),

    skills: z.array(z.object({
        category: z.string().min(1),
        items: z.array(z.string().min(1)).min(1)
    })).min(1),

    experience: z.array(z.object({
        company: z.string().min(1),
        title: z.string().min(1),
        location: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        bullets: z.array(z.string().min(1)).min(1)
    })).default([]),

    projects: z.array(z.object({
        name: z.string().min(1),
        technologies: z.array(z.string()).default([]),
        url: z.string().optional(),
        bullets: z.array(z.string().min(1)).min(1)
    })).default([]),

    education: z.array(z.object({
        degree: z.string().min(1),
        institution: z.string().min(1),
        graduationYear: z.string().optional(),
        cgpa: z.string().optional(),
        coursework: z.array(z.string()).optional()
    })).default([]),

    certifications: z.array(z.string()).default([]),

    sectionOrder: z.enum(["projects_first", "experience_first"]).optional(),

    keywordAnalysis: z.object({
        importantKeywords: z.array(z.string()).default([]),
        matchedKeywords: z.array(z.string()).default([]),
        partiallyMatchedKeywords: z.array(z.string()).default([]),
        missingKeywords: z.array(z.string()).default([]),
        suggestions: z.array(z.string()).default([])
    }).default({
        importantKeywords: [],
        matchedKeywords: [],
        partiallyMatchedKeywords: [],
        missingKeywords: [],
        suggestions: []
    })
})

const PLACEHOLDER_VALUES = new Set([
    "n/a",
    "na",
    "none",
    "null",
    "undefined",
    "not provided",
    "not available",
    "-"
])

function cleanText(value) {
    if (typeof value !== "string") return ""
    const trimmed = value.replace(/\s+/g, " ").trim()
    if (!trimmed || PLACEHOLDER_VALUES.has(trimmed.toLowerCase())) {
        return ""
    }
    return trimmed
}

function cleanOptionalText(value) {
    const text = cleanText(value)
    return text || undefined
}

function dedupeStrings(arr) {
    if (!Array.isArray(arr)) return []
    const seen = new Set()
    const out = []
    for (const raw of arr) {
        const val = cleanText(raw)
        if (!val) continue
        const key = val.toLowerCase()
        if (seen.has(key)) continue
        seen.add(key)
        out.push(val)
    }
    return out
}

function normalizeTailoredResume(parsed) {
    const candidateRaw = parsed?.candidate || {}
    const experience = Array.isArray(parsed?.experience)
        ? parsed.experience
            .map((exp) => ({
                company: cleanText(exp?.company),
                title: cleanText(exp?.title),
                location: cleanOptionalText(exp?.location),
                startDate: cleanOptionalText(exp?.startDate),
                endDate: cleanOptionalText(exp?.endDate),
                bullets: dedupeStrings(exp?.bullets)
            }))
            .filter((exp) => exp.company && exp.title && exp.bullets.length > 0)
        : []

    const projects = Array.isArray(parsed?.projects)
        ? parsed.projects
            .map((proj) => ({
                name: cleanText(proj?.name),
                technologies: dedupeStrings(proj?.technologies),
                url: cleanOptionalText(proj?.url),
                bullets: dedupeStrings(proj?.bullets)
            }))
            .filter((proj) => proj.name && proj.bullets.length > 0)
        : []

    const skills = Array.isArray(parsed?.skills)
        ? parsed.skills
            .map((group) => ({
                category: cleanText(group?.category),
                items: dedupeStrings(group?.items)
            }))
            .filter((group) => group.category && group.items.length > 0)
        : []

    const education = Array.isArray(parsed?.education)
        ? parsed.education
            .map((edu) => ({
                degree: cleanText(edu?.degree),
                institution: cleanText(edu?.institution),
                graduationYear: cleanOptionalText(edu?.graduationYear),
                cgpa: cleanOptionalText(edu?.cgpa),
                coursework: dedupeStrings(edu?.coursework)
            }))
            .filter((edu) => edu.degree && edu.institution)
        : []

    const certifications = dedupeStrings(parsed?.certifications)

    const defaultOrder = experience.length > 0 ? "experience_first" : "projects_first"
    const sectionOrder =
        parsed?.sectionOrder === "experience_first" && experience.length > 0
            ? "experience_first"
            : parsed?.sectionOrder === "projects_first"
                ? "projects_first"
                : defaultOrder

    const ka = parsed?.keywordAnalysis || {}
    const ja = parsed?.jobAnalysis || {}

    return {
        jobAnalysis: {
            jobTitle: cleanText(ja.jobTitle) || "Target Role",
            companyName: cleanOptionalText(ja.companyName),
            experienceLevel: cleanOptionalText(ja.experienceLevel),
            criticalRequirements: dedupeStrings(ja.criticalRequirements),
            preferredRequirements: dedupeStrings(ja.preferredRequirements),
            technicalKeywords: dedupeStrings(ja.technicalKeywords),
            responsibilities: dedupeStrings(ja.responsibilities),
            softSkills: dedupeStrings(ja.softSkills)
        },
        candidate: {
            fullName: cleanText(candidateRaw.fullName) || "Candidate",
            headline: cleanText(candidateRaw.headline) || cleanText(ja.jobTitle) || "Software Developer",
            location: cleanOptionalText(candidateRaw.location),
            phone: cleanOptionalText(candidateRaw.phone),
            email: cleanOptionalText(candidateRaw.email),
            linkedin: cleanOptionalText(candidateRaw.linkedin),
            github: cleanOptionalText(candidateRaw.github),
            portfolio: cleanOptionalText(candidateRaw.portfolio)
        },
        professionalSummary: cleanText(parsed?.professionalSummary),
        skills,
        experience,
        projects,
        education,
        certifications,
        sectionOrder,
        keywordAnalysis: {
            importantKeywords: dedupeStrings(ka.importantKeywords),
            matchedKeywords: dedupeStrings(ka.matchedKeywords),
            partiallyMatchedKeywords: dedupeStrings(ka.partiallyMatchedKeywords),
            missingKeywords: dedupeStrings(ka.missingKeywords),
            suggestions: dedupeStrings(ka.suggestions)
        }
    }
}

function stripUngroundedMetrics(bullet, srcLower) {
    // Remove clauses with fabricated percentages (e.g., "by 40%", "30% faster") or large counts ("1,000+ users") not present in source.
    const metricTokens = bullet.match(/\b\d[\d,]*(?:\.\d+)?\s*(?:%|\+|x\b|k\b|m\b)/gi) || []
    for (const token of metricTokens) {
        const numericCore = token.replace(/[^\d.]/g, "")
        if (numericCore && !srcLower.includes(numericCore)) {
            return bullet
                .replace(/\s*,?\s*(?:reducing|increasing|improving|boosting|achieving|handling|serving)\b[^.;]*?\b\d[\d,]*(?:\.\d+)?\s*(?:%|\+|x\b|k\b|m\b)[^.;]*/gi, "")
                .replace(/\s*\([^)]*\b\d[\d,]*(?:\.\d+)?\s*(?:%|\+|x\b|k\b|m\b)[^)]*\)/gi, "")
                .replace(/\s+by\s+\d[\d,]*(?:\.\d+)?\s*%/gi, "")
                .replace(/\s+/g, " ")
                .replace(/,\s*$/, "")
                .trim()
        }
    }
    return bullet
}

/**
 * Strips contact/URL/metric/unverified-skill fields that do not appear in the candidate's supplied source text
 * so placeholder contact details, invented repo URLs, missing skills, or fabricated CGPAs/metrics never slip into the PDF.
 */
function applyFactualGroundings(normalized, sourceText, keywordAnalysisReport = null) {
    const srcLower = String(sourceText || "").toLowerCase()
    const srcDigits = String(sourceText || "").replace(/\D/g, "")

    const blockedMissingTerms = new Set(
        (keywordAnalysisReport?.missing || [])
            .map((m) => String(m?.requirement || "").trim().toLowerCase())
            .filter((term) => term && !srcLower.includes(term))
    )

    const filteredSkills = (normalized.skills || [])
        .map((group) => ({
            ...group,
            items: (group.items || []).filter((item) => !blockedMissingTerms.has(String(item || "").trim().toLowerCase()))
        }))
        .filter((group) => group.items.length > 0)

    const grounded = {
        ...normalized,
        candidate: { ...normalized.candidate },
        skills: filteredSkills.length > 0 ? filteredSkills : normalized.skills,
        experience: (normalized.experience || []).map((exp) => ({
            ...exp,
            bullets: (exp.bullets || []).map((b) => stripUngroundedMetrics(b, srcLower)).filter(Boolean)
        })),
        projects: (normalized.projects || []).map((proj) => {
            const nextProj = {
                ...proj,
                bullets: (proj.bullets || []).map((b) => stripUngroundedMetrics(b, srcLower)).filter(Boolean)
            }
            if (nextProj.url) {
                const cleanUrl = nextProj.url.replace(/^https?:\/\/(www\.)?/i, "").toLowerCase()
                if (!srcLower.includes(cleanUrl) && !srcLower.includes(nextProj.url.toLowerCase())) {
                    delete nextProj.url
                }
            }
            return nextProj
        }),
        education: normalized.education.map((edu) => ({ ...edu }))
    }

    if (keywordAnalysisReport) {
        grounded.keywordAnalysis = {
            importantKeywords: (keywordAnalysisReport.requirements || []).slice(0, 18).map((r) => r.requirement),
            matchedKeywords: (keywordAnalysisReport.demonstrated || []).map((r) => r.requirement),
            partiallyMatchedKeywords: (keywordAnalysisReport.partiallyDemonstrated || []).map((r) => r.requirement),
            missingKeywords: (keywordAnalysisReport.missing || []).map((r) => r.requirement),
            suggestions: (keywordAnalysisReport.missing || [])
                .map((r) => r.gapSuggestion)
                .filter(Boolean)
                .slice(0, 6)
        }
    }

    if (grounded.candidate.email && !srcLower.includes(grounded.candidate.email.toLowerCase())) {
        delete grounded.candidate.email
    }

    if (grounded.candidate.phone) {
        const phoneDigits = grounded.candidate.phone.replace(/\D/g, "")
        if (phoneDigits.length < 7 || !srcDigits.includes(phoneDigits.slice(-7))) {
            delete grounded.candidate.phone
        }
    }

    for (const key of ["linkedin", "github", "portfolio"]) {
        const val = grounded.candidate[key]
        if (!val) continue
        const cleanHandle = val.replace(/^https?:\/\/(www\.)?/i, "").toLowerCase()
        if (!srcLower.includes(cleanHandle) && !srcLower.includes(val.toLowerCase())) {
            delete grounded.candidate[key]
        }
    }

    for (const edu of grounded.education) {
        if (edu.cgpa) {
            const numMatch = edu.cgpa.match(/\d+(?:\.\d+)?/)
            if (numMatch && !srcLower.includes(numMatch[0].toLowerCase())) {
                delete edu.cgpa
            }
        }
    }

    return grounded
}

function buildStrictJsonSchema(zodSchema) {
    const raw = zodToJsonSchema(zodSchema, { $refStrategy: "none" })
    const sanitize = (node) => {
        if (!node || typeof node !== "object") return node
        if (Array.isArray(node)) return node.map(sanitize)

        const copy = { ...node }
        delete copy.$schema
        if (copy.type === "object" && copy.properties) {
            copy.additionalProperties = false
            copy.required = Object.keys(copy.properties)
        }
        for (const key of Object.keys(copy)) {
            if (copy[key] && typeof copy[key] === "object") {
                copy[key] = sanitize(copy[key])
            }
        }
        return copy
    }

    return sanitize(raw)
}

function stableEntryId(prefix, existingId, idx) {
    const clean = cleanText(existingId)
    if (clean) return clean
    const hash = crypto.createHash("sha1").update(`${prefix}_${idx}_${Date.now()}`).digest("hex").slice(0, 6)
    return `${prefix}_${idx}_${hash}`
}

function normalizeSectionLayout(rawLayout, sectionOrder) {
    const defaultOrder =
        sectionOrder === "experience_first"
            ? ["summary", "skills", "experience", "projects", "education", "certifications"]
            : ["summary", "skills", "projects", "experience", "education", "certifications"]

    const rawOrder = Array.isArray(rawLayout?.order) ? rawLayout.order : []
    const validSet = new Set(RESUME_SECTION_KEYS)
    const normalizedOrder = []
    const seen = new Set()

    for (const key of rawOrder) {
        if (validSet.has(key) && !seen.has(key)) {
            seen.add(key)
            normalizedOrder.push(key)
        }
    }
    for (const fallbackKey of defaultOrder) {
        if (!seen.has(fallbackKey)) {
            seen.add(fallbackKey)
            normalizedOrder.push(fallbackKey)
        }
    }

    const hiddenSections = Array.isArray(rawLayout?.hiddenSections)
        ? Array.from(new Set(rawLayout.hiddenSections.filter((k) => validSet.has(k))))
        : []

    return {
        order: normalizedOrder,
        hiddenSections
    }
}

function normalizeSectionTitles(rawTitles) {
    const out = { ...DEFAULT_SECTION_TITLES }
    if (rawTitles && typeof rawTitles === "object") {
        for (const key of RESUME_SECTION_KEYS) {
            const val = cleanText(rawTitles[key])
            if (val) out[key] = val
        }
    }
    return out
}

function normalizeEditableResume(parsed) {
    const base = normalizeTailoredResume(parsed)
    const rawSkills = Array.isArray(parsed?.skills) ? parsed.skills : []
    const rawExp = Array.isArray(parsed?.experience) ? parsed.experience : []
    const rawProj = Array.isArray(parsed?.projects) ? parsed.projects : []
    const rawEdu = Array.isArray(parsed?.education) ? parsed.education : []

    return {
        ...base,
        skills: base.skills.map((group, idx) => ({
            id: cleanText(rawSkills[idx]?.id) || `skill_${idx}`,
            hidden: Boolean(rawSkills[idx]?.hidden),
            ...group
        })),
        experience: base.experience.map((exp, idx) => ({
            id: cleanText(rawExp[idx]?.id) || `exp_${idx}`,
            hidden: Boolean(rawExp[idx]?.hidden),
            ...exp
        })),
        projects: base.projects.map((proj, idx) => ({
            id: cleanText(rawProj[idx]?.id) || `proj_${idx}`,
            hidden: Boolean(rawProj[idx]?.hidden),
            ...proj
        })),
        education: base.education.map((edu, idx) => ({
            id: cleanText(rawEdu[idx]?.id) || `edu_${idx}`,
            hidden: Boolean(rawEdu[idx]?.hidden),
            ...edu
        })),
        sectionLayout: normalizeSectionLayout(parsed?.sectionLayout, base.sectionOrder),
        sectionTitles: normalizeSectionTitles(parsed?.sectionTitles)
    }
}

function normalizeResumeStyle(rawStyle) {
    const merged = {
        ...DEFAULT_RESUME_STYLE,
        ...(rawStyle && typeof rawStyle === "object" ? rawStyle : {})
    }
    if (typeof merged.bodyFontPt === "number") {
        merged.bodyFontPt = Math.min(11, Math.max(9, +merged.bodyFontPt.toFixed(1)))
    }
    if (typeof merged.lineHeight === "number") {
        merged.lineHeight = Math.min(1.5, Math.max(1.15, +merged.lineHeight.toFixed(2)))
    }
    return resumeStyleSchema.parse(merged)
}

module.exports = {
    ALLOWED_FONT_FAMILIES,
    RESUME_SECTION_KEYS,
    DEFAULT_SECTION_TITLES,
    DEFAULT_RESUME_STYLE,
    resumeStyleSchema,
    tailoredResumeSchema,
    normalizeTailoredResume,
    normalizeEditableResume,
    normalizeResumeStyle,
    applyFactualGroundings,
    stripUngroundedMetrics,
    stableEntryId,
    buildStrictJsonSchema
}
