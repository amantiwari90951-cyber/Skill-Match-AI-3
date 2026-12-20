const { z } = require("zod")
const { generateStructuredJsonWithModel } = require("./aiProvider")
const {
    PROMPT_CHAR_LIMITS,
    UNTRUSTED_DATA_SYSTEM_RULE,
    sanitizeUntrustedText,
    wrapUntrustedBlock
} = require("./promptSafety")

const PROVENANCE_LABELS = {
    official_resource: "Official resource",
    candidate_reported: "Candidate reported",
    editorial_collection: "Editorial question collection",
    representative_practice: "Representative practice"
}

const VALID_INTERVIEW_ROUNDS = [
    "Online Assessment",
    "Coding Round",
    "Technical Interview",
    "Managerial Interview",
    "HR Interview",
    "Behavioral Interview",
    "System Design"
]

const VALID_EXPERIENCE_LEVELS = [
    "Internship",
    "Fresher / New Graduate",
    "0-2 years",
    "Experienced"
]

const VALID_QUESTION_TYPES = [
    "coding",
    "theoretical",
    "sql",
    "aptitude",
    "system_design",
    "hr_behavioral"
]

const extractedQuestionItemSchema = z.object({
    questionTitle: z.string().min(5).max(160),
    questionText: z.string().min(15),
    shortAnswer: z.string().min(10),
    detailedExplanation: z.string().min(20),
    solutionApproach: z.array(z.string()).min(1).max(8),
    example: z.string().optional().default(""),
    programmingSolutions: z.object({
        cpp: z.string().optional().default(""),
        java: z.string().optional().default(""),
        python: z.string().optional().default(""),
        javascript: z.string().optional().default("")
    }).optional().default({}),
    sqlSnippet: z.string().optional().default(""),
    timeComplexity: z.string().optional().default(""),
    spaceComplexity: z.string().optional().default(""),
    edgeCases: z.array(z.string()).max(6).optional().default([]),
    followUpQuestions: z.array(z.string()).max(5).optional().default([]),
    role: z.string().default("Software Engineer"),
    hiringTrack: z.string().optional().default(""),
    experienceLevel: z.enum(VALID_EXPERIENCE_LEVELS).default("Fresher / New Graduate"),
    interviewRound: z.enum(VALID_INTERVIEW_ROUNDS).default("Technical Interview"),
    topics: z.array(z.string()).min(1).max(6),
    difficulty: z.enum(["Easy", "Medium", "Hard"]).default("Medium"),
    questionType: z.enum(VALID_QUESTION_TYPES).default("coding")
})

const adminExtractedQuestionsSchema = z.object({
    proposedQuestions: z.array(extractedQuestionItemSchema).max(8)
})

/**
 * Extracts paraphrased candidate interview questions from supplied article text for Admin curation review.
 */
async function extractCandidateQuestionsFromArticle({
    companyName,
    sourceUrl,
    sourceTitle,
    articleText,
    provenanceType = "candidate_reported",
    modelId
}) {
    const cleanText = sanitizeUntrustedText(articleText, PROMPT_CHAR_LIMITS.sourceArticle)
    if (!cleanText || cleanText.length < 80) {
        return { proposedQuestions: [], modelUsed: null }
    }

    const systemPrompt = [
        "You are a careful editorial curator for Skill Match AI's company interview question bank.",
        "Extract ONLY genuine interview questions clearly discussed or listed in the supplied public source text.",
        "Paraphrase concisely in clean educational phrasing — never copy entire paragraphs verbatim and never invent questions, dates, or claims not present in the source.",
        "Provide original, accurate Skill Match AI educational explanations, step-by-step approaches, complexity, and short runnable code only when appropriate for coding problems.",
        "Return strict JSON matching the schema (at most 6 distinct questions).",
        "",
        UNTRUSTED_DATA_SYSTEM_RULE
    ].join("\n")

    const prompt = [
        `Target company: ${sanitizeUntrustedText(companyName, PROMPT_CHAR_LIMITS.companyName)}`,
        `Source title: ${sanitizeUntrustedText(sourceTitle || "Public Interview Source", PROMPT_CHAR_LIMITS.sourceTitle)}`,
        `Source URL: ${sanitizeUntrustedText(sourceUrl, PROMPT_CHAR_LIMITS.sourceUrl)}`,
        `Planned classification: ${PROVENANCE_LABELS[provenanceType] || provenanceType}`,
        "",
        "Source Excerpt:",
        wrapUntrustedBlock("source_excerpt", articleText, PROMPT_CHAR_LIMITS.sourceArticle, "")
    ].join("\n")

    const { data, selectedModel } = await generateStructuredJsonWithModel({
        prompt,
        systemPrompt,
        schema: adminExtractedQuestionsSchema,
        schemaName: "AdminExtractedCompanyQuestions",
        modelId
    })

    return {
        proposedQuestions: data.proposedQuestions || [],
        modelUsed: {
            id: selectedModel.id,
            displayName: selectedModel.displayName,
            provider: selectedModel.provider
        }
    }
}

module.exports = {
    PROVENANCE_LABELS,
    extractCandidateQuestionsFromArticle
}
