const { DEFAULT_RESUME_STYLE } = require("./resumeSchema")
const {
    FIT_TIERS,
    resolveStyleMetrics,
    applyFitTierContent
} = require("./resumeTemplate")

const MM_TO_PT = 72 / 25.4

function resolvePdfKitFonts(fontFamily) {
    if (fontFamily === "Georgia" || fontFamily === "Times New Roman") {
        return {
            regular: "Times-Roman",
            bold: "Times-Bold",
            italic: "Times-Italic"
        }
    }
    return {
        regular: "Helvetica",
        bold: "Helvetica-Bold",
        italic: "Helvetica-Oblique"
    }
}

async function renderPdfKitBuffer(tailoredResume, tierIndex = 0, styleConfig = DEFAULT_RESUME_STYLE) {
    const { default: PDFDocument } = await import("pdfkit")
    return new Promise((resolve, reject) => {
        const tierSpec = FIT_TIERS[Math.min(Math.max(0, tierIndex), FIT_TIERS.length - 1)]
        const data = applyFitTierContent(tailoredResume, tierSpec)
        const metrics = resolveStyleMetrics(tierSpec, styleConfig)
        const fonts = resolvePdfKitFonts(styleConfig?.fontFamily)
        const marginTB = +(metrics.marginTopBottomMm * MM_TO_PT).toFixed(2)
        const marginLR = +(metrics.marginLeftRightMm * MM_TO_PT).toFixed(2)

        const doc = new PDFDocument({
            size: "A4",
            margins: {
                top: marginTB,
                bottom: marginTB,
                left: marginLR,
                right: marginLR
            },
            info: {
                Title: `${data.candidate?.fullName || "Candidate"} - Resume`,
                Author: data.candidate?.fullName || "Skill Match AI"
            }
        })

        const chunks = []
        doc.on("data", (chunk) => chunks.push(chunk))
        doc.on("end", () => resolve(Buffer.concat(chunks)))
        doc.on("error", reject)

        const contentWidth = doc.page.width - marginLR * 2
        const align = metrics.headerAlign === "left" ? "left" : "center"
        const lineGap = Math.max(0.5, (metrics.lineHeight - 1.15) * metrics.bodyPt)

        // Header
        doc.font(fonts.bold)
            .fontSize(metrics.namePt)
            .fillColor("#111827")
            .text(data.candidate?.fullName || "", { align, width: contentWidth })

        if (data.candidate?.headline) {
            doc.moveDown(0.15)
            doc.font(fonts.bold)
                .fontSize(metrics.headlinePt)
                .fillColor("#374151")
                .text(data.candidate.headline, { align, width: contentWidth })
        }

        const contactParts = [
            data.candidate?.location,
            data.candidate?.phone,
            data.candidate?.email,
            data.candidate?.linkedin,
            data.candidate?.github,
            data.candidate?.portfolio
        ].filter(Boolean)

        if (contactParts.length > 0) {
            doc.moveDown(0.2)
            doc.font(fonts.regular)
                .fontSize(metrics.contactPt)
                .fillColor("#374151")
                .text(contactParts.join("  |  "), { align, width: contentWidth })
        }

        doc.y += Math.max(4, metrics.sectionGapPt - 3)
        doc.moveTo(marginLR, doc.y)
            .lineTo(marginLR + contentWidth, doc.y)
            .lineWidth(1.25)
            .strokeColor("#111827")
            .stroke()

        const drawSectionHeading = (rawTitle) => {
            const titleText =
                metrics.headingTextTransform === "uppercase"
                    ? String(rawTitle || "").toUpperCase()
                    : String(rawTitle || "")

            doc.y += metrics.sectionGapPt
            doc.font(fonts.bold)
                .fontSize(metrics.sectionPt)
                .fillColor("#111827")
                .text(titleText, marginLR, doc.y, { width: contentWidth })

            if (metrics.dividerCss !== "none") {
                const isSubtle = metrics.dividerCss.includes("#d1d5db")
                doc.y += 1.5
                doc.moveTo(marginLR, doc.y)
                    .lineTo(marginLR + contentWidth, doc.y)
                    .lineWidth(isSubtle ? 0.5 : 0.75)
                    .strokeColor(isSubtle ? "#d1d5db" : "#9ca3af")
                    .stroke()
            }
            doc.y += Math.max(3, metrics.itemGapPt - 1)
        }

        const drawHeaderRow = (leftBold, leftOrg, rightMeta) => {
            const rowY = doc.y
            const metaWidth = rightMeta ? Math.min(contentWidth * 0.42, 195) : 0
            const leftWidth = rightMeta ? contentWidth - metaWidth - 8 : contentWidth

            if (rightMeta) {
                doc.font(fonts.regular)
                    .fontSize(Math.max(9, metrics.bodyPt - 0.4))
                    .fillColor("#374151")
                    .text(rightMeta, marginLR + leftWidth + 8, rowY, {
                        width: metaWidth,
                        align: "right"
                    })
            }
            const afterMetaY = doc.y

            doc.font(fonts.bold)
                .fontSize(metrics.bodyPt)
                .fillColor("#111827")
                .text(leftBold || "", marginLR, rowY, {
                    width: leftWidth,
                    continued: Boolean(leftOrg)
                })
            if (leftOrg) {
                doc.font(fonts.regular)
                    .fillColor("#1f2937")
                    .text(` — ${leftOrg}`)
            }
            doc.y = Math.max(doc.y, afterMetaY)
        }

        const drawBullets = (bullets = []) => {
            const bulletIndent = marginLR + 10
            const bulletWidth = contentWidth - 10
            for (const b of bullets) {
                doc.y += metrics.bulletGapPt
                doc.font(fonts.regular)
                    .fontSize(metrics.bodyPt)
                    .fillColor("#1f2937")
                    .text(`•  ${String(b || "")}`, bulletIndent, doc.y, {
                        width: bulletWidth,
                        lineGap
                    })
            }
        }

        const titles = tailoredResume?.sectionTitles || {}
        const sectionRenderers = {
            summary: () => {
                if (!data.professionalSummary) return
                drawSectionHeading(titles.summary || "PROFESSIONAL SUMMARY")
                doc.font(fonts.regular)
                    .fontSize(metrics.bodyPt)
                    .fillColor("#1f2937")
                    .text(data.professionalSummary, marginLR, doc.y, {
                        width: contentWidth,
                        lineGap
                    })
            },
            skills: () => {
                if (!data.skills || data.skills.length === 0) return
                drawSectionHeading(titles.skills || "TECHNICAL SKILLS")
                for (const group of data.skills) {
                    doc.font(fonts.bold)
                        .fontSize(metrics.bodyPt)
                        .fillColor("#111827")
                        .text(`${group.category}: `, marginLR, doc.y, {
                            width: contentWidth,
                            continued: true,
                            lineGap
                        })
                    doc.font(fonts.regular)
                        .fillColor("#1f2937")
                        .text((group.items || []).join(", "))
                    doc.y += 1.5
                }
            },
            experience: () => {
                if (!data.experience || data.experience.length === 0) return
                drawSectionHeading(titles.experience || "WORK EXPERIENCE")
                data.experience.forEach((exp, idx) => {
                    if (idx > 0) doc.y += metrics.itemGapPt
                    const dates = [exp.startDate, exp.endDate].filter(Boolean).join(" - ")
                    const rightMeta = [exp.location, dates].filter(Boolean).join(" | ")
                    drawHeaderRow(exp.title, exp.company, rightMeta)
                    drawBullets(exp.bullets || [])
                })
            },
            projects: () => {
                if (!data.projects || data.projects.length === 0) return
                drawSectionHeading(titles.projects || "PROJECTS")
                data.projects.forEach((proj, idx) => {
                    if (idx > 0) doc.y += metrics.itemGapPt
                    drawHeaderRow(proj.name, "", proj.url || "")
                    if (proj.technologies && proj.technologies.length > 0) {
                        doc.font(fonts.bold)
                            .fontSize(Math.max(9, metrics.bodyPt - 0.3))
                            .fillColor("#374151")
                            .text("Technologies: ", marginLR, doc.y + 1, {
                                width: contentWidth,
                                continued: true
                            })
                        doc.font(fonts.regular).text(proj.technologies.join(", "))
                    }
                    drawBullets(proj.bullets || [])
                })
            },
            education: () => {
                if (!data.education || data.education.length === 0) return
                drawSectionHeading(titles.education || "EDUCATION")
                data.education.forEach((edu, idx) => {
                    if (idx > 0) doc.y += metrics.itemGapPt
                    const metaParts = [edu.graduationYear, edu.cgpa ? `CGPA: ${edu.cgpa}` : ""].filter(Boolean)
                    drawHeaderRow(edu.degree, edu.institution, metaParts.join(" | "))
                    if (edu.coursework && edu.coursework.length > 0) {
                        doc.font(fonts.bold)
                            .fontSize(Math.max(9, metrics.bodyPt - 0.3))
                            .fillColor("#374151")
                            .text("Relevant Coursework: ", marginLR, doc.y + 1.5, {
                                width: contentWidth,
                                continued: true
                            })
                        doc.font(fonts.regular).text(edu.coursework.join(", "))
                    }
                })
            },
            certifications: () => {
                if (!data.certifications || data.certifications.length === 0) return
                drawSectionHeading(titles.certifications || "CERTIFICATIONS")
                drawBullets(data.certifications)
            }
        }

        const defaultOrderedKeys =
            data.sectionOrder === "experience_first"
                ? ["summary", "skills", "experience", "projects", "education", "certifications"]
                : ["summary", "skills", "projects", "experience", "education", "certifications"]

        const orderedKeys =
            Array.isArray(tailoredResume?.sectionLayout?.order) && tailoredResume.sectionLayout.order.length > 0
                ? tailoredResume.sectionLayout.order
                : defaultOrderedKeys

        for (const key of orderedKeys) {
            if (sectionRenderers[key]) {
                sectionRenderers[key]()
            }
        }

        doc.end()
    })
}

module.exports = {
    renderPdfKitBuffer
}
