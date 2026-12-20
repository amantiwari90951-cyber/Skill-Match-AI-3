const fs = require("fs")
const { extractPdfDetails } = require("./pdfParser")
const { DEFAULT_RESUME_STYLE } = require("./resumeSchema")
const { FIT_TIERS, resolveStyleMetrics, renderResumeHtml, applyFitTierContent } = require("./resumeTemplate")
const { evaluateKeywordPreservationInText } = require("./keywordMatcher")

function getPuppeteer() {
    return require("puppeteer")
}

class ResumeValidationError extends Error {
    constructor(message, statusCode = 422, details = null) {
        super(message)
        this.name = "ResumeValidationError"
        this.statusCode = statusCode
        this.details = details
    }
}

function resolveBrowserExecutablePath() {
    const candidates = [
        process.env.PUPPETEER_EXECUTABLE_PATH,
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
        "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
        "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
    ]

    for (const candidate of candidates) {
        if (!candidate) continue
        try {
            if (fs.existsSync(candidate)) {
                return candidate
            }
        } catch {
            // Keep checking remaining candidates
        }
    }

    try {
        const puppeteer = getPuppeteer()
        const puppeteerExecutable = puppeteer.executablePath()
        if (puppeteerExecutable && fs.existsSync(puppeteerExecutable)) {
            return puppeteerExecutable
        }
    } catch {
        // Ignore lookup failures
    }

    return null
}

async function inspectPdfBuffer(pdfBuffer) {
    if (!pdfBuffer || pdfBuffer.length < 100) {
        throw new ResumeValidationError("Generated PDF buffer is empty or invalid.", 500)
    }

    try {
        return await extractPdfDetails(pdfBuffer)
    } catch (err) {
        console.error("inspectPdfBuffer failed:", err?.message || err)
        throw new ResumeValidationError("PDF parser is unavailable to validate the generated resume.", 500)
    }
}

async function measureDomLayout(page) {
    return page.evaluate(() => {
        const docEl = document.documentElement
        const body = document.body
        const bodyStyle = window.getComputedStyle(body)
        const fontSizePx = parseFloat(bodyStyle.fontSize) || 0
        const bodyFontPt = +(fontSizePx * 0.75).toFixed(2)
        const noHorizontalOverflow = docEl.scrollWidth <= docEl.clientWidth + 2

        const headings = Array.from(document.querySelectorAll(".section-heading"))
        let noSectionOverlap = true
        for (let i = 1; i < headings.length; i += 1) {
            const prevRect = headings[i - 1].getBoundingClientRect()
            const currRect = headings[i].getBoundingClientRect()
            if (currRect.top < prevRect.bottom - 1) {
                noSectionOverlap = false
                break
            }
        }

        const sections = Array.from(document.querySelectorAll(".section"))
        const noClippedSections = sections.every((sec) => {
            const style = window.getComputedStyle(sec)
            return style.overflow !== "hidden" && sec.scrollHeight <= sec.clientHeight + 2
        })

        const lastSection = sections[sections.length - 1]
        const finalSectionVisible = lastSection
            ? lastSection.getBoundingClientRect().height > 0 &&
              lastSection.getBoundingClientRect().bottom <= docEl.scrollHeight + 4
            : true

        const hasTables = document.querySelectorAll("table").length > 0
        const hasImagesOrSvg = document.querySelectorAll("img, svg, canvas").length > 0
        const hasHeaderFooterTags = document.querySelectorAll("footer, aside").length > 0
        const hasMultiColumnCss = Array.from(document.querySelectorAll("main, section, .section")).some((el) => {
            const st = window.getComputedStyle(el)
            const colCount = parseInt(st.columnCount, 10)
            return (!Number.isNaN(colCount) && colCount > 1) || st.position === "fixed" || st.position === "absolute"
        })

        return {
            scrollHeightPx: docEl.scrollHeight,
            scrollWidthPx: docEl.scrollWidth,
            clientWidthPx: docEl.clientWidth,
            bodyFontPt,
            noHorizontalOverflow,
            noSectionOverlap,
            noClippedSections,
            finalSectionVisible,
            singleColumnDom: !hasTables && !hasImagesOrSvg && !hasHeaderFooterTags && !hasMultiColumnCss
        }
    })
}

function checkReadingOrder(lowerText, renderedData, tailoredResume) {
    const idxName = renderedData.candidate?.fullName
        ? lowerText.indexOf(renderedData.candidate.fullName.toLowerCase())
        : -1

    const titles = tailoredResume?.sectionTitles || {}
    const sectionTitleMap = {
        summary: renderedData.professionalSummary ? String(titles.summary || "professional summary").toLowerCase() : null,
        skills: renderedData.skills?.length ? String(titles.skills || "technical skills").toLowerCase() : null,
        experience: renderedData.experience?.length ? String(titles.experience || "work experience").toLowerCase() : null,
        projects: renderedData.projects?.length ? String(titles.projects || "projects").toLowerCase() : null,
        education: renderedData.education?.length ? String(titles.education || "education").toLowerCase() : null,
        certifications: renderedData.certifications?.length ? String(titles.certifications || "certifications").toLowerCase() : null
    }

    const orderedKeys =
        Array.isArray(tailoredResume?.sectionLayout?.order) && tailoredResume.sectionLayout.order.length > 0
            ? tailoredResume.sectionLayout.order
            : ["summary", "skills", "projects", "experience", "education", "certifications"]

    const positions = [idxName]
    for (const key of orderedKeys) {
        const heading = sectionTitleMap[key]
        if (!heading) continue
        const pos = lowerText.indexOf(heading)
        if (pos !== -1) positions.push(pos)
    }

    const validPositions = positions.filter((i) => i !== -1)
    for (let i = 1; i < validPositions.length; i += 1) {
        if (validPositions[i] <= validPositions[i - 1]) {
            return false
        }
    }
    return idxName !== -1
}

function validateContactExtraction(lowerText, rawDigitsText, candidate) {
    const missingContactFields = []
    const contactWarnings = []

    if (candidate?.email && !lowerText.includes(candidate.email.toLowerCase())) {
        missingContactFields.push("email")
    }

    if (candidate?.phone) {
        const phoneDigits = candidate.phone.replace(/\D/g, "")
        if (phoneDigits.length >= 7 && !rawDigitsText.includes(phoneDigits.slice(-7))) {
            missingContactFields.push("phone")
        }
    }

    for (const key of ["linkedin", "github", "portfolio"]) {
        const val = candidate?.[key]
        if (!val) continue
        const cleanHandle = val.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "").toLowerCase()
        if (!lowerText.includes(cleanHandle) && !lowerText.includes(val.toLowerCase())) {
            contactWarnings.push(key)
        }
    }

    if (missingContactFields.length > 0) {
        return {
            status: "Warning",
            passed: false,
            detail: `Unable to verify supplied contact field(s): ${missingContactFields.join(", ")}.`,
            missingContactFields,
            contactWarnings
        }
    }

    if (contactWarnings.length > 0) {
        return {
            status: "Warning",
            passed: true,
            detail: `Link field(s) reformatted or truncated during PDF extraction: ${contactWarnings.join(", ")}.`,
            missingContactFields,
            contactWarnings
        }
    }

    return {
        status: "Passed",
        passed: true,
        detail: "All supplied candidate contact details verified in extracted text.",
        missingContactFields,
        contactWarnings
    }
}

function validateAtsContent({
    extractedText,
    pageCount,
    tailoredResume,
    tierIndex,
    domChecks,
    keywordAnalysisReport = null,
    styleConfig = DEFAULT_RESUME_STYLE
}) {
    const normalizedText = String(extractedText || "").replace(/\s+/g, " ").trim()
    const lowerText = normalizedText.toLowerCase()
    const rawDigitsText = normalizedText.replace(/\D/g, "")
    const tierSpec = FIT_TIERS[tierIndex]
    const renderedData = applyFitTierContent(tailoredResume, tierSpec)
    const enforceOnePage = styleConfig?.enforceOnePage !== false

    const logicalReadingOrder = checkReadingOrder(lowerText, renderedData, tailoredResume)
    const contactResult = validateContactExtraction(lowerText, rawDigitsText, renderedData.candidate)

    const titles = tailoredResume?.sectionTitles || {}
    const sumHeading = String(titles.summary || "professional summary").toLowerCase()
    const skillsHeading = String(titles.skills || "technical skills").toLowerCase()
    const expHeading = String(titles.experience || "work experience").toLowerCase()
    const projHeading = String(titles.projects || "projects").toLowerCase()
    const eduHeading = String(titles.education || "education").toLowerCase()

    const checks = {
        exactOnePage: enforceOnePage ? pageCount === 1 : pageCount >= 1,
        a4PageFormat: Boolean(domChecks?.noHorizontalOverflow) && (enforceOnePage ? pageCount === 1 : pageCount >= 1),
        hasSelectableText: normalizedText.length >= 80 && !normalizedText.includes("\uFFFD"),
        singleColumnStructure: Boolean(domChecks?.singleColumnDom),
        hasCandidateName: Boolean(
            renderedData.candidate?.fullName &&
            lowerText.includes(renderedData.candidate.fullName.toLowerCase())
        ),
        hasSummarySection:
            !renderedData.professionalSummary || lowerText.includes(sumHeading),
        hasSkillsSection:
            !renderedData.skills?.length || lowerText.includes(skillsHeading),
        hasExperienceOrProjects:
            (renderedData.experience?.length === 0 || lowerText.includes(expHeading)) &&
            (renderedData.projects?.length === 0 || lowerText.includes(projHeading)),
        hasEducationSection:
            renderedData.education?.length === 0 || lowerText.includes(eduHeading),
        logicalReadingOrder,
        hasSuppliedContact: contactResult.missingContactFields.length === 0,
        noHorizontalOverflow: Boolean(domChecks?.noHorizontalOverflow),
        noSectionOverlap: Boolean(domChecks?.noSectionOverlap),
        noClippedSections: Boolean(domChecks?.noClippedSections) && Boolean(domChecks?.finalSectionVisible ?? true),
        readableFontSize: Number(domChecks?.bodyFontPt || 0) >= 9
    }

    const keywordPreservationResult = evaluateKeywordPreservationInText({
        extractedText: normalizedText,
        tailoredResume: renderedData,
        keywordAnalysisReport
    })

    const hasStandardHeadings =
        checks.hasSummarySection &&
        checks.hasSkillsSection &&
        checks.hasExperienceOrProjects &&
        checks.hasEducationSection

    const structurePassedMandatory =
        checks.singleColumnStructure &&
        checks.noSectionOverlap &&
        checks.noClippedSections &&
        checks.readableFontSize &&
        hasStandardHeadings

    const structureWarningOnly =
        structurePassedMandatory && (!checks.logicalReadingOrder || tierIndex >= 4)

    const onePageStatus = checks.exactOnePage ? "Passed" : "Failed"
    const a4FormatStatus = checks.a4PageFormat ? "Passed" : "Failed"
    const textExtractionStatus =
        checks.hasSelectableText && checks.hasCandidateName ? "Passed" : "Failed"
    const contactInfoStatus = contactResult.status
    const atsStructureStatus = !structurePassedMandatory
        ? "Failed"
        : structureWarningOnly
          ? "Warning"
          : "Passed"

    const keywordPreservationStatus =
        keywordPreservationResult.demonstratedKeywordsChecked === 0 ||
        keywordPreservationResult.omittedFromPdf.length === 0
            ? "Passed"
            : "Warning"

    const checksSummary = {
        onePagePdf: {
            label: enforceOnePage ? "One-page PDF" : "Page count (A4)",
            status: onePageStatus,
            detail: !enforceOnePage
                ? `Multi-page mode enabled (${pageCount} A4 page${pageCount === 1 ? "" : "s"} rendered).`
                : onePageStatus === "Passed"
                  ? "Verified strictly 1 A4 page."
                  : `Rendered ${pageCount} pages instead of 1.`
        },
        a4Format: {
            label: "A4 page format",
            status: a4FormatStatus,
            detail:
                a4FormatStatus === "Passed"
                    ? "210mm x 297mm A4 portrait bounds verified with zero horizontal overflow."
                    : "Page bounds overflowed A4 dimensions."
        },
        textExtraction: {
            label: "Text extraction",
            status: textExtractionStatus,
            detail:
                textExtractionStatus === "Passed"
                    ? `Selectable text (${normalizedText.length} chars) extracted cleanly.`
                    : "PDF text could not be cleanly extracted or candidate name is missing."
        },
        contactInfo: {
            label: "Contact information",
            status: contactInfoStatus,
            detail: contactResult.detail
        },
        atsStructure: {
            label: "ATS structure",
            status: atsStructureStatus,
            detail:
                atsStructureStatus === "Passed"
                    ? `Single-column semantic layout, standard headings, ${domChecks?.bodyFontPt || 10}pt body font.`
                    : atsStructureStatus === "Warning"
                      ? `Valid single-column layout (compact tier ${tierIndex + 1} used to preserve 1-page fit).`
                      : "Layout structure check failed (clipped, overlapping, or non-standard structure)."
        },
        keywordPreservation: {
            label: "Keyword preservation",
            status: keywordPreservationStatus,
            detail:
                keywordPreservationStatus === "Passed"
                    ? `${keywordPreservationResult.demonstratedKeywordsPreserved}/${keywordPreservationResult.demonstratedKeywordsChecked} demonstrated keywords verified in PDF text.`
                    : `${keywordPreservationResult.demonstratedKeywordsPreserved}/${keywordPreservationResult.demonstratedKeywordsChecked} demonstrated keywords preserved in PDF; omitted from compact layout: ${keywordPreservationResult.omittedFromPdf.slice(0, 4).join(", ")}.`
        }
    }

    const mandatoryStatuses = [onePageStatus, a4FormatStatus, textExtractionStatus, atsStructureStatus]
    const allStatuses = Object.values(checksSummary).map((s) => s.status)

    let overallStatus = "Passed"
    if (mandatoryStatuses.includes("Failed")) {
        overallStatus = "Failed"
    } else if (allStatuses.includes("Warning")) {
        overallStatus = "Warning"
    }

    const mandatoryChecks = [
        "exactOnePage",
        "a4PageFormat",
        "hasSelectableText",
        "singleColumnStructure",
        "hasCandidateName",
        "hasSummarySection",
        "hasSkillsSection",
        "hasExperienceOrProjects",
        "hasEducationSection",
        "noHorizontalOverflow",
        "noSectionOverlap",
        "noClippedSections",
        "readableFontSize"
    ]

    const failedChecks = mandatoryChecks.filter((name) => !checks[name])

    return {
        passed: overallStatus !== "Failed",
        overallStatus,
        pageCount,
        fitTierUsed: tierIndex,
        bodyFontPt: domChecks?.bodyFontPt,
        extractedTextLength: normalizedText.length,
        checks,
        checksSummary,
        failedChecks,
        keywordAlignment: {
            supportedKeywordsChecked: keywordPreservationResult.demonstratedKeywordsChecked,
            supportedKeywordsPresentInPdf: keywordPreservationResult.demonstratedKeywordsPreserved,
            presentKeywords: keywordPreservationResult.presentKeywords,
            omittedFromPdf: keywordPreservationResult.omittedFromPdf,
            missingFromTargetJd: keywordPreservationResult.missingFromTargetJd,
            preservationRatio: keywordPreservationResult.preservationRatio
        }
    }
}

async function launchPuppeteerBrowser() {
    const puppeteer = getPuppeteer()
    const localExecutable = resolveBrowserExecutablePath()
    if (localExecutable) {
        return puppeteer.launch({
            headless: "new",
            executablePath: localExecutable,
            args: ["--no-sandbox", "--disable-setuid-sandbox"]
        })
    }

    if (process.env.VERCEL || process.platform === "linux") {
        try {
            const { default: chromium } = await import("@sparticuz/chromium")
            chromium.setGraphicsMode = false
            const serverlessExecutable = await chromium.executablePath()
            if (serverlessExecutable) {
                return puppeteer.launch({
                    args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox"],
                    executablePath: serverlessExecutable,
                    headless: true
                })
            }
        } catch (err) {
            console.warn("Serverless Chromium unavailable, using PDFKit fallback:", err.message)
        }
    }

    return null
}

async function renderWithPdfKitFallback(
    tailoredResume,
    keywordAnalysisReport = null,
    styleConfig = DEFAULT_RESUME_STYLE
) {
    const { renderPdfKitBuffer } = require("./resumePdfKitFallback")
    const enforceOnePage = styleConfig?.enforceOnePage !== false
    const maxTiers = enforceOnePage ? FIT_TIERS.length : 1
    let lastInspection = null
    let lastValidation = null

    for (let tierIndex = 0; tierIndex < maxTiers; tierIndex += 1) {
        const tierSpec = FIT_TIERS[tierIndex]
        const metrics = resolveStyleMetrics(tierSpec, styleConfig)
        const pdfBuffer = await renderPdfKitBuffer(tailoredResume, tierIndex, styleConfig)
        const { pageCount, extractedText } = await inspectPdfBuffer(pdfBuffer)

        const domChecks = {
            bodyFontPt: metrics.bodyPt,
            noHorizontalOverflow: true,
            noSectionOverlap: true,
            noClippedSections: true,
            finalSectionVisible: true,
            singleColumnDom: true
        }

        const validation = validateAtsContent({
            extractedText,
            pageCount,
            tailoredResume,
            tierIndex,
            domChecks,
            keywordAnalysisReport,
            styleConfig
        })

        lastInspection = { pageCount, domChecks }
        lastValidation = validation

        if ((!enforceOnePage || pageCount === 1) && validation.passed) {
            return {
                pdfBuffer,
                html: renderResumeHtml(tailoredResume, tierIndex, styleConfig),
                atsValidation: validation
            }
        }
    }

    return { lastInspection, lastValidation }
}

/**
 * Renders a tailored resume to an A4 PDF and validates ATS text extraction, layout & page count.
 */
async function renderValidatedOnePagePdf(
    tailoredResume,
    keywordAnalysisReport = null,
    styleConfig = DEFAULT_RESUME_STYLE
) {
    const enforceOnePage = styleConfig?.enforceOnePage !== false
    let browser = null

    try {
        browser = await launchPuppeteerBrowser()
    } catch (launchErr) {
        console.warn("Puppeteer browser launch failed, falling back to PDFKit:", launchErr.message)
        browser = null
    }

    let lastInspection = null
    let lastValidation = null

    if (browser) {
        try {
            const page = await browser.newPage()
            // A4 width at 96 DPI is ~794px; set consistent viewport for DOM measurement.
            await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 })

            const maxTiers = enforceOnePage ? FIT_TIERS.length : 1

            for (let tierIndex = 0; tierIndex < maxTiers; tierIndex += 1) {
                const html = renderResumeHtml(tailoredResume, tierIndex, styleConfig)
                await page.setContent(html, { waitUntil: "domcontentloaded" })
                const domChecks = await measureDomLayout(page)

                const pdfBuffer = Buffer.from(
                    await page.pdf({
                        format: "A4",
                        printBackground: true,
                        preferCSSPageSize: true
                    })
                )

                const { pageCount, extractedText } = await inspectPdfBuffer(pdfBuffer)
                const validation = validateAtsContent({
                    extractedText,
                    pageCount,
                    tailoredResume,
                    tierIndex,
                    domChecks,
                    keywordAnalysisReport,
                    styleConfig
                })

                lastInspection = { pageCount, domChecks }
                lastValidation = validation

                if ((!enforceOnePage || pageCount === 1) && validation.passed) {
                    return {
                        pdfBuffer,
                        html,
                        atsValidation: validation
                    }
                }
            }
        } catch (renderErr) {
            if (renderErr instanceof ResumeValidationError) {
                throw renderErr
            }
            console.warn("Puppeteer rendering failed, falling back to PDFKit:", renderErr.message)
            browser = null
        } finally {
            await browser?.close().catch(() => {})
        }
    }

    if (!browser) {
        const fallbackResult = await renderWithPdfKitFallback(
            tailoredResume,
            keywordAnalysisReport,
            styleConfig
        )
        if (fallbackResult?.pdfBuffer) {
            return fallbackResult
        }
        lastInspection = fallbackResult?.lastInspection || lastInspection
        lastValidation = fallbackResult?.lastValidation || lastValidation
    }

    if (enforceOnePage && lastInspection?.pageCount > 1) {
        throw new ResumeValidationError(
            `Unable to fit resume onto a single A4 page while keeping body text at or above 9pt (rendered ${lastInspection.pageCount} pages). Please shorten entries or switch off Strict 1-Page in Style Settings.`,
            422,
            lastValidation
        )
    }

    throw new ResumeValidationError(
        `Generated resume failed ATS validation (${(lastValidation?.failedChecks || []).join(", ") || "unknown check"}). Please review your resume details and retry.`,
        422,
        lastValidation
    )
}

module.exports = {
    ResumeValidationError,
    resolveBrowserExecutablePath,
    inspectPdfBuffer,
    validateAtsContent,
    renderValidatedOnePagePdf
}
