const { z } = require("zod")
const { resolveAiModel } = require("../config/aiModels")
const {
    AiServiceError,
    hasGoogleAiClient,
    generateStructuredJsonWithModel
} = require("./aiProvider")
const {
    analyzeJobAndCandidateEvidence
} = require("./keywordMatcher")
const {
    tailoredResumeSchema,
    normalizeTailoredResume,
    applyFactualGroundings
} = require("./resumeSchema")
const { ResumeValidationError, renderValidatedOnePagePdf } = require("./resumePdfEngine")
const {
    PROMPT_CHAR_LIMITS,
    UNTRUSTED_DATA_SYSTEM_RULE,
    wrapUntrustedBlock
} = require("./promptSafety")

const INTERVIEW_REPORT_SYSTEM_PROMPT = `You are an expert technical career coach. Respond strictly with a valid JSON object matching the requested interview preparation schema. Do not include markdown fences or extra commentary.

${UNTRUSTED_DATA_SYSTEM_RULE}`

const interviewReportSchema = z.object({
    matchScore: z.number().min(0).max(100).describe("A score between 0 and 100 indicating how well the candidate's profile matches the job description"),
    technicalQuestions: z.array(z.object({
        question: z.string().min(1).describe("The technical question that can be asked in the interview"),
        intention: z.string().min(1).describe("The intention of interviewer behind asking this question"),
        answer: z.string().min(1).describe("How to answer this question, what points to cover, what approach to take etc.")
    })).min(1).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().min(1).describe("The behavioral question that can be asked in the interview"),
        intention: z.string().min(1).describe("The intention of interviewer behind asking this question"),
        answer: z.string().min(1).describe("How to answer this question, what points to cover, what approach to take etc.")
    })).min(1).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().min(1).describe("The skill which the candidate is lacking"),
        severity: z.enum(["low", "medium", "high"]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().min(1).describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string().min(1)).min(1).describe("List of tasks to be done on this day to follow the preparation plan")
    })).min(1).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().min(1).describe("The title of the job for which the interview report is generated")
})

function extractJobTitle(jobDescription) {
    const match = (jobDescription || "").match(/[A-Za-z][A-Za-z\s&+-]*?(?:Engineer|Developer|Manager|Analyst|Architect|Lead|Specialist|Consultant|Designer|Product|Research)/i)
    return match && match[0] ? match[0].trim() : "Interview Preparation Plan"
}

function buildFallbackInterviewReport({ resume, selfDescription, jobDescription }) {
    const profileText = [resume, selfDescription].filter(Boolean).join(" ")
    const keywordMatches = ["react", "node", "javascript", "typescript", "python", "aws", "sql", "system design", "leadership", "api", "frontend", "backend"]
    const matchScore = Math.min(98, Math.max(45, keywordMatches.reduce((score, keyword) => {
        return score + (profileText.toLowerCase().includes(keyword) && jobDescription.toLowerCase().includes(keyword) ? 8 : 0)
    }, 52)))

    return {
        matchScore: Math.round(matchScore),
        technicalQuestions: [
            {
                question: "Describe a project where you improved performance or scalability.",
                intention: "Assess architecture, trade-offs, and ownership.",
                answer: "Explain the problem, your approach, metrics, and why the solution scaled."
            },
            {
                question: "How would you design a reliable API for high traffic?",
                intention: "Evaluate backend fundamentals and system design judgment.",
                answer: "Discuss requirements, caching, rate limiting, observability, database choices, and failure handling."
            }
        ],
        behavioralQuestions: [
            {
                question: "Tell me about a time you handled conflict or a difficult teammate situation.",
                intention: "Understand collaboration, communication, and maturity.",
                answer: "Share the context, your actions, and the result with a focus on ownership and learning."
            }
        ],
        skillGaps: [
            {
                skill: "System design depth",
                severity: "medium"
            }
        ],
        preparationPlan: [
            {
                day: 1,
                focus: "Role-specific fundamentals",
                tasks: [
                    "Review the job description and map key skills to your experience.",
                    "Prepare 3 strong examples for impact and leadership questions."
                ]
            },
            {
                day: 2,
                focus: "Technical depth",
                tasks: [
                    "Practice 2 coding problems relevant to the role.",
                    "Review core data structures and API design fundamentals."
                ]
            }
        ],
        title: extractJobTitle(jobDescription)
    }
}

function buildInterviewReportPrompt({ resume, selfDescription, jobDescription }) {
    return `Analyze the candidate profile against the target job description and generate a detailed, personalized interview preparation report.

Candidate Resume:
${wrapUntrustedBlock("candidate_resume", resume, PROMPT_CHAR_LIMITS.resume)}

Candidate Self Description:
${wrapUntrustedBlock("candidate_self_description", selfDescription, PROMPT_CHAR_LIMITS.selfDescription)}

Target Job Description:
${wrapUntrustedBlock("target_job_description", jobDescription, PROMPT_CHAR_LIMITS.jobDescription, "")}

Return ONLY a valid JSON object matching this exact schema:
- matchScore: number from 0 to 100
- title: concise job role title
- technicalQuestions: array of objects with { question, intention, answer } (5-6 role-specific questions)
- behavioralQuestions: array of objects with { question, intention, answer } (3 role-specific questions)
- skillGaps: array of objects with { skill, severity: "low" | "medium" | "high" }
- preparationPlan: array of objects with { day: number (1..7), focus: string, tasks: string[] }`
}

const RESUME_SYSTEM_PROMPT = `You are a Senior ATS Compatibility Engineer, Technical Recruiter, and Professional Resume Writer.
Your task is to tailor the candidate's factual background to the target job description using the verified keyword analysis and return ONLY a single valid JSON object matching the schema.

${UNTRUSTED_DATA_SYSTEM_RULE}

STRICT ZERO-HALLUCINATION POLICY (MANDATORY):
1. NEVER invent work experience, internships, job titles, employers, project names, programming languages, frameworks, tools, certifications, awards, degrees, institutions, graduation years, CGPA/GPA, dates, or numerical metrics (%, latency, users, revenue, team size) that are NOT explicitly supported by the candidate's supplied resume or self-description.
2. NEVER insert any MISSING skill from the keyword analysis into skills, summary, experience, or projects.
3. If contact fields (phone, email, location, linkedin, github, portfolio) or dates/CGPA are missing in the candidate's input, OMIT them.
4. Do NOT assign senior titles to students or entry-level candidates.

CONTENT OPTIMIZATION & ONE-PAGE FIT:
1. Prioritize the demonstrated and partially demonstrated keywords from the verified keyword analysis naturally in the Professional Summary, Technical Skills, Work Experience, and Projects sections.
2. Headline: align truthfully to the candidate's actual qualification/level and target role.
3. Professional Summary: 2-4 crisp lines targeting the role without generic fluff.
4. Technical Skills: group cleanly by category, putting job-critical demonstrated skills first.
5. Work Experience & Projects:
   - Rank projects and roles by relevance to the target JD (most relevant first).
   - Rewrite bullets using Action + Technical Implementation + Demonstrated Outcome (preserving factual truth).
   - Keep bullets concise so the full resume fits cleanly on ONE A4 page (typically 2-3 tight bullets per item, top 2-4 projects/roles).
   - Set sectionOrder to "projects_first" for students or entry-level candidates with little/no work experience, or "experience_first" for candidates with relevant work experience.
6. Do NOT output markdown fences, explanations, HTML, or internal reasoning.`

function buildTailoredResumePrompt({ resume, selfDescription, jobDescription, keywordAnalysisReport }) {
    const keywordContextBlock = keywordAnalysisReport
        ? `\n<verified_keyword_analysis>
Job Title: ${keywordAnalysisReport.jobProfile?.jobTitle || "Target Role"}
Demonstrated Skills (MUST prioritize naturally in resume where truthful): ${(keywordAnalysisReport.demonstrated || []).map((r) => `${r.requirement} (${r.evidence})`).join("; ") || "None"}
Partially Demonstrated (highlight adjacent/transferable evidence truthfully): ${(keywordAnalysisReport.partiallyDemonstrated || []).map((r) => `${r.requirement} (${r.evidence})`).join("; ") || "None"}
Missing Skills (DO NOT add these to the resume): ${(keywordAnalysisReport.missing || []).map((r) => r.requirement).join(", ") || "None"}
Ranked Project/Experience Relevance: ${(keywordAnalysisReport.projectRelevance || []).map((p) => `${p.projectOrRoleName} [${p.relevance}]`).join("; ") || "None"}
</verified_keyword_analysis>\n`
        : ""

    return `Tailor a strict one-page, ATS-compatible resume for the candidate below targeting the provided job description.
${keywordContextBlock}
Candidate Resume:
${wrapUntrustedBlock("candidate_resume", resume, PROMPT_CHAR_LIMITS.resume)}

Candidate Self Description:
${wrapUntrustedBlock("candidate_self_description", selfDescription, PROMPT_CHAR_LIMITS.selfDescription)}

Target Job Description:
${wrapUntrustedBlock("target_job_description", jobDescription, PROMPT_CHAR_LIMITS.jobDescription, "")}

Return ONLY a valid JSON object matching this schema:
{
  "jobAnalysis": {
    "jobTitle": string,
    "companyName": string (optional),
    "experienceLevel": string (optional),
    "criticalRequirements": string[],
    "preferredRequirements": string[],
    "technicalKeywords": string[],
    "responsibilities": string[],
    "softSkills": string[]
  },
  "candidate": {
    "fullName": string,
    "headline": string,
    "location": string (optional, only if supplied),
    "phone": string (optional, only if supplied),
    "email": string (optional, only if supplied),
    "linkedin": string (optional, only if supplied),
    "github": string (optional, only if supplied),
    "portfolio": string (optional, only if supplied)
  },
  "professionalSummary": string (2-4 concise lines),
  "skills": [{ "category": string, "items": string[] }],
  "experience": [{ "company": string, "title": string, "location": string?, "startDate": string?, "endDate": string?, "bullets": string[] }],
  "projects": [{ "name": string, "technologies": string[], "url": string?, "bullets": string[] }],
  "education": [{ "degree": string, "institution": string, "graduationYear": string?, "cgpa": string?, "coursework": string[]? }],
  "certifications": string[],
  "sectionOrder": "projects_first" | "experience_first",
  "keywordAnalysis": {
    "importantKeywords": string[],
    "matchedKeywords": string[],
    "partiallyMatchedKeywords": string[],
    "missingKeywords": string[],
    "suggestions": string[]
  }
}`
}

function validateReportPayload(payload) {
    const normalized = { ...payload }
    if (typeof normalized.matchScore === "number") {
        normalized.matchScore = Math.min(100, Math.max(0, Math.round(normalized.matchScore)))
    }
    return interviewReportSchema.parse(normalized)
}

async function generateInterviewReport({ resume, selfDescription, jobDescription, modelId }) {
    const selectedModel = resolveAiModel(modelId)
    const prompt = buildInterviewReportPrompt({ resume, selfDescription, jobDescription })

    let reportData
    if (selectedModel.provider === "google" && !hasGoogleAiClient()) {
        reportData = buildFallbackInterviewReport({ resume, selfDescription, jobDescription })
    } else if (selectedModel.provider === "google") {
        try {
            const result = await generateStructuredJsonWithModel({
                prompt,
                systemPrompt: INTERVIEW_REPORT_SYSTEM_PROMPT,
                schema: interviewReportSchema,
                schemaName: "interview_report",
                validatePayload: validateReportPayload,
                modelId: selectedModel.id
            })
            reportData = result.data
        } catch (error) {
            console.warn("AI interview generation failed; using fallback response:", error.message)
            reportData = buildFallbackInterviewReport({ resume, selfDescription, jobDescription })
        }
    } else {
        const result = await generateStructuredJsonWithModel({
            prompt,
            systemPrompt: INTERVIEW_REPORT_SYSTEM_PROMPT,
            schema: interviewReportSchema,
            schemaName: "interview_report",
            validatePayload: validateReportPayload,
            modelId: selectedModel.id
        })
        reportData = result.data
    }

    return {
        ...reportData,
        aiModelId: selectedModel.id,
        aiModelName: selectedModel.displayName,
        aiProvider: selectedModel.provider
    }
}

/**
 * Generates an ATS-compatible, strictly one-page tailored resume PDF using the selected AI model,
 * grounded in deterministic job-specific keyword evidence analysis.
 * Never falls back to fabricated resume data or silently switches AI providers.
 */
async function generateTailoredResume({
    resume,
    selfDescription,
    jobDescription,
    modelId,
    keywordAnalysisReport = null,
    skipPdfRender = false
}) {
    const selectedModel = resolveAiModel(modelId)

    const effectiveKeywordReport =
        keywordAnalysisReport ||
        (await analyzeJobAndCandidateEvidence({
            resume,
            selfDescription,
            jobDescription,
            modelId: selectedModel.id
        }))

    const prompt = buildTailoredResumePrompt({
        resume,
        selfDescription,
        jobDescription,
        keywordAnalysisReport: effectiveKeywordReport
    })

    const { data: rawStructured } = await generateStructuredJsonWithModel({
        prompt,
        systemPrompt: RESUME_SYSTEM_PROMPT,
        schema: tailoredResumeSchema,
        schemaName: "tailored_resume",
        validatePayload: (payload) => tailoredResumeSchema.parse(payload),
        modelId: selectedModel.id
    })

    const normalized = normalizeTailoredResume(rawStructured)
    const grounded = applyFactualGroundings(
        normalized,
        [resume, selfDescription].filter(Boolean).join("\n"),
        effectiveKeywordReport
    )
    const validatedResume = tailoredResumeSchema.parse(grounded)

    if (skipPdfRender) {
        return {
            tailoredResume: validatedResume,
            keywordAnalysisReport: effectiveKeywordReport,
            pdfBuffer: null,
            html: null,
            atsValidation: null,
            aiModelId: selectedModel.id,
            aiModelName: selectedModel.displayName,
            aiProvider: selectedModel.provider
        }
    }

    const { pdfBuffer, html, atsValidation } = await renderValidatedOnePagePdf(
        validatedResume,
        effectiveKeywordReport
    )

    return {
        tailoredResume: validatedResume,
        keywordAnalysisReport: effectiveKeywordReport,
        pdfBuffer,
        html,
        atsValidation,
        aiModelId: selectedModel.id,
        aiModelName: selectedModel.displayName,
        aiProvider: selectedModel.provider
    }
}

async function generateResumePdf({ resume, selfDescription, jobDescription, modelId }) {
    const result = await generateTailoredResume({
        resume,
        selfDescription,
        jobDescription,
        modelId
    })
    return result.pdfBuffer
}

module.exports = {
    generateInterviewReport,
    generateTailoredResume,
    generateResumePdf,
    analyzeJobAndCandidateEvidence,
    generateStructuredJsonWithModel,
    AiServiceError,
    ResumeValidationError,
    interviewReportSchema,
    tailoredResumeSchema
}
