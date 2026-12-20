const { z } = require("zod")
const { generateStructuredJsonWithModel } = require("./aiProvider")
const {
    PROMPT_CHAR_LIMITS,
    UNTRUSTED_DATA_SYSTEM_RULE,
    wrapUntrustedBlock
} = require("./promptSafety")

const DEFAULT_SCORING_WEIGHTS = Object.freeze({
    critical: 70,
    preferred: 20,
    responsibilities: 10
})

const SCORE_DISCLAIMER =
    "Internal job-description alignment score computed deterministically from verified resume evidence (70% critical & core requirements, 20% preferred qualifications, 10% responsibilities & competencies). This is not a real employer ATS score, screening threshold, or guarantee of shortlisting."

const SYNONYM_MAP = {
    "reactjs": "react",
    "react.js": "react",
    "react js": "react",
    "react hooks": "react",
    "nodejs": "node.js",
    "node js": "node.js",
    "node": "node.js",
    "expressjs": "express.js",
    "express js": "express.js",
    "express": "express.js",
    "nextjs": "next.js",
    "next js": "next.js",
    "vuejs": "vue.js",
    "vue js": "vue.js",
    "vue": "vue.js",
    "angularjs": "angular",
    "angular.js": "angular",
    "js": "javascript",
    "es6": "javascript",
    "ecmascript": "javascript",
    "javascript (es6+)": "javascript",
    "ts": "typescript",
    "py": "python",
    "python3": "python",
    "postgres": "postgresql",
    "psql": "postgresql",
    "mongo": "mongodb",
    "mongodb / mongoose": "mongodb",
    "mongoose": "mongodb",
    "restful": "rest api",
    "restful api": "rest api",
    "restful apis": "rest api",
    "rest api": "rest api",
    "rest apis": "rest api",
    "rest api development": "rest api",
    "graphql api": "graphql",
    "html5": "html",
    "css3": "css",
    "scss": "sass/scss",
    "sass": "sass/scss",
    "git version control": "git",
    "version control (git)": "git",
    "amazon web services": "aws",
    "aws cloud": "aws",
    "google cloud platform": "gcp",
    "google cloud": "gcp",
    "docker containers": "docker",
    "containerization (docker)": "docker",
    "k8s": "kubernetes",
    "ci/cd": "ci/cd",
    "ci cd": "ci/cd",
    "continuous integration": "ci/cd",
    "continuous deployment": "ci/cd",
    "continuous integration / continuous deployment": "ci/cd",
    "llm": "generative ai",
    "llms": "generative ai",
    "large language models": "generative ai",
    "genai": "generative ai",
    "generative ai": "generative ai",
    "oop": "object-oriented programming",
    "object oriented programming": "object-oriented programming",
    "object-oriented programming": "object-oriented programming",
    "dsa": "data structures & algorithms",
    "data structures and algorithms": "data structures & algorithms",
    "data structures & algorithms": "data structures & algorithms",
    "automated testing": "testing",
    "unit testing": "testing"
}

const REVERSE_SYNONYMS = Object.entries(SYNONYM_MAP).reduce((acc, [alias, canonical]) => {
    if (!acc[canonical]) acc[canonical] = new Set([canonical])
    acc[canonical].add(alias)
    return acc
}, {})

const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in", "into",
    "is", "of", "on", "or", "the", "to", "with", "using", "experience", "skills",
    "skill", "knowledge", "strong", "understanding", "ability", "working",
    "development", "engineering", "building", "design", "familiarity", "proficiency"
])

const NO_EVIDENCE_PATTERNS = [
    /^none$/i,
    /^n\/a$/i,
    /^na$/i,
    /^not provided$/i,
    /^no relevant/i,
    /^no evidence/i,
    /^no supporting/i,
    /^not mentioned/i,
    /^missing$/i,
    /^-$/
]

const STATUS_RANK = {
    missing: 0,
    partially_demonstrated: 1,
    demonstrated: 2
}

const IMPORTANCE_RANK = {
    responsibility: 1,
    preferred: 2,
    important: 3,
    critical: 4
}

const keywordEvidenceAnalysisSchema = z.object({
    jobProfile: z.object({
        jobTitle: z.string().min(1),
        companyName: z.string().optional(),
        requiredExperience: z.string().optional(),
        preferredQualifications: z.array(z.string()).default([]),
        languages: z.array(z.string()).default([]),
        frameworksAndLibraries: z.array(z.string()).default([]),
        databases: z.array(z.string()).default([]),
        toolsAndCloud: z.array(z.string()).default([]),
        technicalConcepts: z.array(z.string()).default([]),
        responsibilities: z.array(z.string()).default([]),
        softSkills: z.array(z.string()).default([]),
        domainRequirements: z.array(z.string()).default([]),
        certifications: z.array(z.string()).default([])
    }),
    requirements: z.array(z.object({
        requirement: z.string().min(1),
        importance: z.enum(["critical", "important", "preferred", "responsibility"]),
        category: z.enum([
            "critical_skill",
            "technical_keyword",
            "preferred_qualification",
            "responsibility",
            "soft_skill",
            "domain_or_certification"
        ]),
        status: z.enum(["demonstrated", "partially_demonstrated", "missing"]),
        evidence: z.string().default(""),
        explanation: z.string().optional(),
        gapSuggestion: z.string().optional()
    })).min(1),
    projectRelevance: z.array(z.object({
        projectOrRoleName: z.string().min(1),
        relevance: z.enum(["high", "medium", "low"]),
        matchedRequirements: z.array(z.string()).default([]),
        reason: z.string().default("")
    })).default([])
})

const KEYWORD_SYSTEM_PROMPT = `You are a Senior Technical Recruiter and ATS Job-Alignment Analyst.
Compare the target job description ONLY against factual evidence present in the candidate's supplied resume and self-description.

${UNTRUSTED_DATA_SYSTEM_RULE}

RULES (STRICT ZERO-HALLUCINATION):
1. Extract the distinct job requirements and classify each by true importance:
   - "critical": mandatory / explicitly required core skills, languages, frameworks, or qualifications.
   - "important": strongly emphasized core technical keywords or concepts needed for day-to-day execution.
   - "preferred": nice-to-have, bonus, or preferred qualifications.
   - "responsibility": core role responsibilities, domain duties, or essential soft skills (collaboration, communication, ownership).
2. Avoid duplicate or synonymous entries (for example, do NOT output both "React" and "React.js", or both "Node.js" and "NodeJS").
3. Classify each requirement strictly as:
   - "demonstrated": explicitly supported by work/internship experience, academic/personal projects, certifications, or verified resume skills. Quote concrete evidence from the candidate's profile.
   - "partially_demonstrated": transferable or adjacent experience exists (e.g., deployed on Vercel when JD asks for AWS, or built MySQL schemas when JD asks for PostgreSQL), NOT exact mastery. Explain clearly what exists and what still needs proof.
   - "missing": zero reliable evidence in the candidate's resume/self-description. Set evidence to "No supporting evidence found in supplied resume or profile." and give a legitimate, ethical gapSuggestion explaining how to build or demonstrate it (never tell the candidate to fabricate skills).
4. Rank the candidate's actual projects or work roles in projectRelevance ("high" | "medium" | "low") by relevance to the target JD.`

function buildKeywordAnalysisPrompt({ resume, selfDescription, jobDescription }) {
    return `Analyze the job description and evaluate candidate evidence strictly from the provided inputs.

Candidate Resume:
${wrapUntrustedBlock("candidate_resume", resume, PROMPT_CHAR_LIMITS.resume)}

Candidate Self Description:
${wrapUntrustedBlock("candidate_self_description", selfDescription, PROMPT_CHAR_LIMITS.selfDescription)}

Target Job Description:
${wrapUntrustedBlock("target_job_description", jobDescription, PROMPT_CHAR_LIMITS.jobDescription, "")}

Return ONLY a valid JSON object matching this exact structure:
{
  "jobProfile": {
    "jobTitle": string,
    "companyName": string (optional),
    "requiredExperience": string (optional),
    "preferredQualifications": string[],
    "languages": string[],
    "frameworksAndLibraries": string[],
    "databases": string[],
    "toolsAndCloud": string[],
    "technicalConcepts": string[],
    "responsibilities": string[],
    "softSkills": string[],
    "domainRequirements": string[],
    "certifications": string[]
  },
  "requirements": [
    {
      "requirement": string,
      "importance": "critical" | "important" | "preferred" | "responsibility",
      "category": "critical_skill" | "technical_keyword" | "preferred_qualification" | "responsibility" | "soft_skill" | "domain_or_certification",
      "status": "demonstrated" | "partially_demonstrated" | "missing",
      "evidence": string,
      "explanation": string (optional),
      "gapSuggestion": string (optional, especially for partially_demonstrated or missing)
    }
  ],
  "projectRelevance": [
    {
      "projectOrRoleName": string,
      "relevance": "high" | "medium" | "low",
      "matchedRequirements": string[],
      "reason": string
    }
  ]
}`
}

function normalizeKeywordKey(raw) {
    const cleaned = String(raw || "")
        .toLowerCase()
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/[()]/g, " ")
        .replace(/\s+/g, " ")
        .trim()

    if (!cleaned) return ""
    if (SYNONYM_MAP[cleaned]) {
        return SYNONYM_MAP[cleaned]
    }
    return cleaned
}

function tokenizeMeaningful(text) {
    return String(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9.#+/+-]+/g, " ")
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
}

function termAppearsInText(term, lowerText) {
    if (!term || !lowerText) return false
    const clean = term.toLowerCase().trim()
    if (!clean) return false
    if (clean.length <= 3 && /^[a-z0-9]+$/i.test(clean)) {
        const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(lowerText)
    }
    return lowerText.includes(clean)
}

function requirementMentionedInSource(requirement, canonicalKey, sourceLower) {
    const variants = new Set([requirement.toLowerCase().trim(), canonicalKey])
    const aliasSet = REVERSE_SYNONYMS[canonicalKey]
    if (aliasSet) {
        for (const alias of aliasSet) {
            variants.add(alias)
        }
    }

    for (const variant of variants) {
        if (termAppearsInText(variant, sourceLower)) {
            return true
        }
    }

    const reqTokens = tokenizeMeaningful(requirement)
    if (reqTokens.length >= 2) {
        const matched = reqTokens.filter((token) => termAppearsInText(token, sourceLower))
        if (matched.length === reqTokens.length || (reqTokens.length >= 3 && matched.length >= Math.ceil(reqTokens.length * 0.65))) {
            return true
        }
    }

    return false
}

function evidenceGroundedInSource(evidence, sourceLower) {
    const trimmed = String(evidence || "").trim()
    if (!trimmed) return false
    if (NO_EVIDENCE_PATTERNS.some((re) => re.test(trimmed))) {
        return false
    }

    const tokens = tokenizeMeaningful(trimmed)
    if (tokens.length === 0) return false
    const overlap = tokens.filter((t) => termAppearsInText(t, sourceLower))
    return overlap.length >= Math.min(2, tokens.length)
}

function validateAndDeduplicateRequirements(rawRequirements, sourceText) {
    const sourceLower = String(sourceText || "").toLowerCase()
    const dedupMap = new Map()

    for (const item of rawRequirements || []) {
        const requirement = String(item?.requirement || "").trim()
        const canonicalKey = normalizeKeywordKey(requirement)
        if (!requirement || !canonicalKey) continue

        let status = item.status
        let evidence = String(item.evidence || "").trim()
        let explanation = item.explanation ? String(item.explanation).trim() : undefined
        let gapSuggestion = item.gapSuggestion ? String(item.gapSuggestion).trim() : undefined

        const hasValidEvidence = evidenceGroundedInSource(evidence, sourceLower)
        const hasDirectMatch = requirementMentionedInSource(requirement, canonicalKey, sourceLower)

        if (status === "demonstrated") {
            if (!hasDirectMatch && !hasValidEvidence) {
                status = "missing"
                evidence = "No supporting evidence found in supplied resume or profile."
            } else if (!hasDirectMatch && hasValidEvidence) {
                status = "partially_demonstrated"
                explanation =
                    explanation ||
                    `Related experience found in profile, though "${requirement}" itself is not directly stated.`
            } else if (hasDirectMatch && !hasValidEvidence) {
                evidence = `Directly referenced in supplied resume or profile (${requirement}).`
            }
        } else if (status === "partially_demonstrated") {
            if (!hasValidEvidence && !hasDirectMatch) {
                status = "missing"
                evidence = "No supporting evidence found in supplied resume or profile."
            }
        }

        if (status === "missing") {
            evidence = "No supporting evidence found in supplied resume or profile."
            if (!gapSuggestion) {
                gapSuggestion = `Build hands-on experience or a small verifiable project demonstrating ${requirement} before adding it to your resume.`
            }
        }

        const candidateEntry = {
            requirement,
            normalizedKey: canonicalKey,
            importance: item.importance || "important",
            category: item.category || "technical_keyword",
            status,
            evidence,
            explanation,
            gapSuggestion
        }

        const existing = dedupMap.get(canonicalKey)
        if (!existing) {
            dedupMap.set(canonicalKey, candidateEntry)
        } else {
            // Merge duplicates without double counting: keep highest importance & strongest verified status
            const keepImportance =
                (IMPORTANCE_RANK[candidateEntry.importance] || 0) > (IMPORTANCE_RANK[existing.importance] || 0)
                    ? candidateEntry.importance
                    : existing.importance
            const preferCandidateStatus =
                (STATUS_RANK[candidateEntry.status] || 0) > (STATUS_RANK[existing.status] || 0)

            dedupMap.set(canonicalKey, {
                ...(preferCandidateStatus ? candidateEntry : existing),
                importance: keepImportance,
                requirement:
                    existing.requirement.length <= candidateEntry.requirement.length
                        ? existing.requirement
                        : candidateEntry.requirement,
                gapSuggestion: existing.gapSuggestion || candidateEntry.gapSuggestion
            })
        }
    }

    return Array.from(dedupMap.values())
}

function getBucketForImportance(importance) {
    if (importance === "critical" || importance === "important") return "critical"
    if (importance === "preferred") return "preferred"
    return "responsibilities"
}

function getItemSubWeight(importance) {
    if (importance === "critical") return 1.5
    if (importance === "important") return 1
    return 1
}

function getStatusCredit(status) {
    if (status === "demonstrated") return 1
    if (status === "partially_demonstrated") return 0.5
    return 0
}

/**
 * Computes a deterministic, reproducible 0-100 alignment score from verified requirements.
 * Re-normalizes configured bucket weights if a job description omits one of the buckets.
 */
function computeDeterministicKeywordScore(requirements, weightsConfig = DEFAULT_SCORING_WEIGHTS) {
    const weights = {
        critical: Number(weightsConfig?.critical ?? DEFAULT_SCORING_WEIGHTS.critical),
        preferred: Number(weightsConfig?.preferred ?? DEFAULT_SCORING_WEIGHTS.preferred),
        responsibilities: Number(weightsConfig?.responsibilities ?? DEFAULT_SCORING_WEIGHTS.responsibilities)
    }

    const buckets = {
        critical: { items: [], earnedUnits: 0, maxUnits: 0, configuredWeight: weights.critical },
        preferred: { items: [], earnedUnits: 0, maxUnits: 0, configuredWeight: weights.preferred },
        responsibilities: { items: [], earnedUnits: 0, maxUnits: 0, configuredWeight: weights.responsibilities }
    }

    for (const req of requirements || []) {
        const bucketName = getBucketForImportance(req.importance)
        const unitWeight = getItemSubWeight(req.importance)
        const credit = getStatusCredit(req.status)
        buckets[bucketName].items.push(req)
        buckets[bucketName].maxUnits += unitWeight
        buckets[bucketName].earnedUnits += unitWeight * credit
    }

    const activeWeightSum = Object.values(buckets).reduce(
        (sum, b) => sum + (b.items.length > 0 ? b.configuredWeight : 0),
        0
    )

    let weightedTotal = 0
    const bucketBreakdown = {}

    for (const [key, bucket] of Object.entries(buckets)) {
        const effectiveWeight =
            bucket.items.length > 0 && activeWeightSum > 0
                ? (bucket.configuredWeight / activeWeightSum) * 100
                : 0
        const ratio = bucket.maxUnits > 0 ? bucket.earnedUnits / bucket.maxUnits : 0
        weightedTotal += ratio * effectiveWeight

        bucketBreakdown[key] = {
            configuredWeightPct: bucket.configuredWeight,
            effectiveWeightPct: +effectiveWeight.toFixed(1),
            itemCount: bucket.items.length,
            scorePct: Math.round(ratio * 100)
        }
    }

    const alignmentScore = Math.min(100, Math.max(0, Math.round(weightedTotal)))

    const sortByPriority = (list) =>
        [...list].sort((a, b) => (IMPORTANCE_RANK[b.importance] || 0) - (IMPORTANCE_RANK[a.importance] || 0))

    const demonstrated = sortByPriority(requirements.filter((r) => r.status === "demonstrated"))
    const partiallyDemonstrated = sortByPriority(requirements.filter((r) => r.status === "partially_demonstrated"))
    const missing = sortByPriority(requirements.filter((r) => r.status === "missing"))

    const criticalRequirements = requirements.filter((r) => r.importance === "critical")
    const importantRequirements = requirements.filter((r) => r.importance === "important")
    const preferredRequirements = requirements.filter((r) => r.importance === "preferred")
    const responsibilities = requirements.filter((r) => r.importance === "responsibility")

    return {
        alignmentScore,
        weightsUsed: {
            critical: bucketBreakdown.critical.effectiveWeightPct,
            preferred: bucketBreakdown.preferred.effectiveWeightPct,
            responsibilities: bucketBreakdown.responsibilities.effectiveWeightPct
        },
        bucketBreakdown,
        counts: {
            total: requirements.length,
            demonstrated: demonstrated.length,
            partiallyDemonstrated: partiallyDemonstrated.length,
            missing: missing.length,
            criticalTotal: criticalRequirements.length,
            criticalDemonstrated: criticalRequirements.filter((r) => r.status === "demonstrated").length,
            importantTotal: importantRequirements.length,
            preferredTotal: preferredRequirements.length,
            responsibilitiesTotal: responsibilities.length
        },
        demonstrated,
        partiallyDemonstrated,
        missing,
        criticalRequirements,
        importantRequirements,
        preferredRequirements,
        responsibilities,
        scoreDisclaimer: SCORE_DISCLAIMER
    }
}

/**
 * Runs JD keyword extraction + evidence-based matching through the selected AI model,
 * verifies evidence against source text, and computes deterministic alignment scoring.
 */
async function analyzeJobAndCandidateEvidence({
    resume,
    selfDescription,
    jobDescription,
    modelId,
    scoringWeights = DEFAULT_SCORING_WEIGHTS
}) {
    const prompt = buildKeywordAnalysisPrompt({ resume, selfDescription, jobDescription })
    const { data: rawAnalysis, selectedModel } = await generateStructuredJsonWithModel({
        prompt,
        systemPrompt: KEYWORD_SYSTEM_PROMPT,
        schema: keywordEvidenceAnalysisSchema,
        schemaName: "keyword_evidence_analysis",
        validatePayload: (payload) => keywordEvidenceAnalysisSchema.parse(payload),
        modelId
    })

    const sourceText = [resume, selfDescription].filter(Boolean).join("\n")
    const verifiedRequirements = validateAndDeduplicateRequirements(rawAnalysis.requirements, sourceText)
    const deterministic = computeDeterministicKeywordScore(verifiedRequirements, scoringWeights)

    return {
        ...deterministic,
        jobProfile: rawAnalysis.jobProfile,
        requirements: verifiedRequirements,
        projectRelevance: rawAnalysis.projectRelevance || [],
        model: {
            id: selectedModel.id,
            displayName: selectedModel.displayName,
            provider: selectedModel.provider
        },
        analyzedAt: new Date().toISOString()
    }
}

/**
 * Checks whether demonstrated skills (and partial skills used in the resume) appear in the extracted PDF text.
 * Never requires missing skills to be present.
 */
function evaluateKeywordPreservationInText({ extractedText, tailoredResume, keywordAnalysisReport }) {
    const lowerPdfText = String(extractedText || "").toLowerCase()

    const demonstratedTerms = []
    if (keywordAnalysisReport?.demonstrated?.length) {
        for (const item of keywordAnalysisReport.demonstrated) {
            if (item.category === "responsibility" || item.category === "soft_skill") continue
            demonstratedTerms.push(item.requirement)
        }
    } else if (tailoredResume?.keywordAnalysis?.matchedKeywords?.length) {
        demonstratedTerms.push(...tailoredResume.keywordAnalysis.matchedKeywords)
    }

    const uniqueTerms = Array.from(new Set(demonstratedTerms.map((t) => String(t || "").trim()).filter(Boolean)))

    const presentKeywords = []
    const omittedFromPdf = []

    for (const term of uniqueTerms) {
        const canonical = normalizeKeywordKey(term)
        if (requirementMentionedInSource(term, canonical, lowerPdfText)) {
            presentKeywords.push(term)
        } else {
            omittedFromPdf.push(term)
        }
    }

    const missingSkills = keywordAnalysisReport?.missing?.length
        ? keywordAnalysisReport.missing.map((m) => m.requirement)
        : tailoredResume?.keywordAnalysis?.missingKeywords || []

    return {
        demonstratedKeywordsChecked: uniqueTerms.length,
        demonstratedKeywordsPreserved: presentKeywords.length,
        presentKeywords,
        omittedFromPdf,
        missingFromTargetJd: missingSkills,
        preservationRatio: uniqueTerms.length > 0 ? +(presentKeywords.length / uniqueTerms.length).toFixed(2) : 1
    }
}

module.exports = {
    DEFAULT_SCORING_WEIGHTS,
    SCORE_DISCLAIMER,
    keywordEvidenceAnalysisSchema,
    normalizeKeywordKey,
    validateAndDeduplicateRequirements,
    computeDeterministicKeywordScore,
    analyzeJobAndCandidateEvidence,
    evaluateKeywordPreservationInText
}
