const { DEFAULT_RESUME_STYLE } = require("./resumeSchema")

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
}

const FIT_TIERS = [
    {
        tier: 0,
        marginTopBottomMm: 11.5,
        marginLeftRightMm: 13,
        namePt: 19.5,
        headlinePt: 10.5,
        contactPt: 9.2,
        sectionPt: 11,
        bodyPt: 10,
        lineHeight: 1.36,
        sectionGapPt: 9,
        itemGapPt: 5.5,
        bulletGapPt: 2,
        maxExperiences: 10,
        maxProjects: 10,
        maxBulletsPerExp: 6,
        maxBulletsPerProj: 5,
        maxSkillGroups: 10,
        maxCerts: 10,
        includeCoursework: true
    },
    {
        tier: 1,
        marginTopBottomMm: 10,
        marginLeftRightMm: 11.5,
        namePt: 18.5,
        headlinePt: 10,
        contactPt: 9,
        sectionPt: 10.5,
        bodyPt: 9.6,
        lineHeight: 1.3,
        sectionGapPt: 7,
        itemGapPt: 4.5,
        bulletGapPt: 1.5,
        maxExperiences: 10,
        maxProjects: 10,
        maxBulletsPerExp: 5,
        maxBulletsPerProj: 4,
        maxSkillGroups: 10,
        maxCerts: 8,
        includeCoursework: true
    },
    {
        tier: 2,
        marginTopBottomMm: 9.5,
        marginLeftRightMm: 10.5,
        namePt: 18,
        headlinePt: 9.8,
        contactPt: 9,
        sectionPt: 10.2,
        bodyPt: 9.2,
        lineHeight: 1.24,
        sectionGapPt: 5.5,
        itemGapPt: 3.5,
        bulletGapPt: 1,
        maxExperiences: 6,
        maxProjects: 6,
        maxBulletsPerExp: 4,
        maxBulletsPerProj: 3,
        maxSkillGroups: 8,
        maxCerts: 6,
        includeCoursework: true
    },
    {
        tier: 3,
        marginTopBottomMm: 9.5,
        marginLeftRightMm: 10.5,
        namePt: 18,
        headlinePt: 9.8,
        contactPt: 9,
        sectionPt: 10.2,
        bodyPt: 9.2,
        lineHeight: 1.23,
        sectionGapPt: 5,
        itemGapPt: 3.5,
        bulletGapPt: 1,
        maxExperiences: 4,
        maxProjects: 4,
        maxBulletsPerExp: 3,
        maxBulletsPerProj: 3,
        maxSkillGroups: 6,
        maxCerts: 4,
        includeCoursework: false
    },
    {
        tier: 4,
        marginTopBottomMm: 9,
        marginLeftRightMm: 10,
        namePt: 18,
        headlinePt: 9.6,
        contactPt: 9,
        sectionPt: 10,
        bodyPt: 9.1,
        lineHeight: 1.21,
        sectionGapPt: 4.5,
        itemGapPt: 3,
        bulletGapPt: 0.8,
        maxExperiences: 3,
        maxProjects: 3,
        maxBulletsPerExp: 2,
        maxBulletsPerProj: 2,
        maxSkillGroups: 5,
        maxCerts: 3,
        includeCoursework: false
    },
    {
        tier: 5,
        marginTopBottomMm: 9,
        marginLeftRightMm: 10,
        namePt: 18,
        headlinePt: 9.5,
        contactPt: 9,
        sectionPt: 10,
        bodyPt: 9,
        lineHeight: 1.19,
        sectionGapPt: 4,
        itemGapPt: 2.5,
        bulletGapPt: 0.5,
        maxExperiences: 2,
        maxProjects: 2,
        maxBulletsPerExp: 2,
        maxBulletsPerProj: 2,
        maxSkillGroups: 4,
        maxCerts: 2,
        includeCoursework: false
    }
]

function resolveStyleMetrics(tierSpec, styleConfig) {
    const style = { ...DEFAULT_RESUME_STYLE, ...(styleConfig || {}) }

    const marginMap = {
        narrow: { topBottom: 9.5, leftRight: 10 },
        standard: { topBottom: 11.5, leftRight: 13 },
        wide: { topBottom: 14, leftRight: 16 }
    }
    const spacingMap = {
        compact: { sectionGap: 6.5, itemGap: 4, bulletGap: 1.2 },
        standard: { sectionGap: 9, itemGap: 5.5, bulletGap: 2 },
        spacious: { sectionGap: 12, itemGap: 7, bulletGap: 2.8 }
    }
    const headingScaleMap = {
        compact: { namePt: 18, headlinePt: 10, sectionPt: 10.5 },
        standard: { namePt: 19.5, headlinePt: 10.5, sectionPt: 11 },
        prominent: { namePt: 21.5, headlinePt: 11, sectionPt: 11.8 }
    }

    const baseMargin = marginMap[style.marginPreset] || marginMap.standard
    const baseSpacing = spacingMap[style.sectionSpacing] || spacingMap.standard
    const baseHeadings = headingScaleMap[style.headingScale] || headingScaleMap.standard

    // At tier 0 use user style metrics faithfully; on compact fallback tiers tighten proportionally without going below 9pt body.
    const ratio = tierSpec.tier === 0 ? 1 : Math.max(0.75, tierSpec.bodyPt / 10)
    const bodyPt = tierSpec.tier === 0
        ? Math.min(11, Math.max(9, Number(style.bodyFontPt || 10)))
        : Math.max(9, Math.min(Number(style.bodyFontPt || 10), tierSpec.bodyPt))

    const lineHeight = tierSpec.tier === 0
        ? Math.min(1.5, Math.max(1.15, Number(style.lineHeight || 1.35)))
        : Math.min(Number(style.lineHeight || 1.35), tierSpec.lineHeight)

    const fontMap = {
        Calibri: "Calibri, Arial, Helvetica, sans-serif",
        Arial: "Arial, Helvetica, sans-serif",
        Helvetica: "Helvetica, Arial, sans-serif",
        Georgia: "Georgia, 'Times New Roman', serif",
        "Times New Roman": "'Times New Roman', Georgia, serif"
    }

    return {
        fontCss: fontMap[style.fontFamily] || fontMap.Calibri,
        marginTopBottomMm: tierSpec.tier === 0 ? baseMargin.topBottom : Math.min(baseMargin.topBottom, tierSpec.marginTopBottomMm),
        marginLeftRightMm: tierSpec.tier === 0 ? baseMargin.leftRight : Math.min(baseMargin.leftRight, tierSpec.marginLeftRightMm),
        namePt: +(baseHeadings.namePt * (tierSpec.tier === 0 ? 1 : 0.94)).toFixed(1),
        headlinePt: +(baseHeadings.headlinePt * (tierSpec.tier === 0 ? 1 : 0.95)).toFixed(1),
        contactPt: Math.max(9, +(bodyPt - 0.6).toFixed(1)),
        sectionPt: Math.max(10, +(baseHeadings.sectionPt * (tierSpec.tier === 0 ? 1 : 0.94)).toFixed(1)),
        bodyPt: +bodyPt.toFixed(1),
        lineHeight: +lineHeight.toFixed(2),
        sectionGapPt: +(baseSpacing.sectionGap * ratio).toFixed(1),
        itemGapPt: +(baseSpacing.itemGap * ratio).toFixed(1),
        bulletGapPt: +(baseSpacing.bulletGap * ratio).toFixed(1),
        headingTextTransform: style.headingEmphasis === "titlecase_bold" ? "none" : "uppercase",
        dividerCss:
            style.dividerStyle === "none"
                ? "none"
                : style.dividerStyle === "subtle"
                  ? "0.5pt solid #d1d5db"
                  : "0.75pt solid #9ca3af",
        headerAlign: style.headerAlignment === "left" ? "left" : "center"
    }
}

function filterVisibleResumeContent(resume) {
    const hiddenSections = new Set(resume?.sectionLayout?.hiddenSections || [])

    return {
        ...resume,
        professionalSummary: hiddenSections.has("summary") ? "" : resume?.professionalSummary || "",
        skills: hiddenSections.has("skills")
            ? []
            : (resume?.skills || []).filter((g) => !g?.hidden),
        experience: hiddenSections.has("experience")
            ? []
            : (resume?.experience || []).filter((e) => !e?.hidden),
        projects: hiddenSections.has("projects")
            ? []
            : (resume?.projects || []).filter((p) => !p?.hidden),
        education: hiddenSections.has("education")
            ? []
            : (resume?.education || []).filter((e) => !e?.hidden),
        certifications: hiddenSections.has("certifications")
            ? []
            : resume?.certifications || []
    }
}

function applyFitTierContent(resume, tierSpec) {
    const visible = filterVisibleResumeContent(resume)
    return {
        ...visible,
        skills: (visible.skills || []).slice(0, tierSpec.maxSkillGroups),
        experience: (visible.experience || []).slice(0, tierSpec.maxExperiences).map((exp) => ({
            ...exp,
            bullets: (exp.bullets || []).slice(0, tierSpec.maxBulletsPerExp)
        })),
        projects: (visible.projects || []).slice(0, tierSpec.maxProjects).map((proj) => ({
            ...proj,
            bullets: (proj.bullets || []).slice(0, tierSpec.maxBulletsPerProj)
        })),
        education: (visible.education || []).map((edu) => ({
            ...edu,
            coursework: tierSpec.includeCoursework ? edu.coursework : []
        })),
        certifications: (visible.certifications || []).slice(0, tierSpec.maxCerts)
    }
}

function buildContactLine(candidate) {
    const parts = [
        candidate.location,
        candidate.phone,
        candidate.email,
        candidate.linkedin,
        candidate.github,
        candidate.portfolio
    ].filter(Boolean)

    return parts.map((item) => escapeHtml(item)).join(" &nbsp;|&nbsp; ")
}

function renderExperienceSection(experience, headingTitle = "WORK EXPERIENCE") {
    if (!experience || experience.length === 0) return ""

    const itemsHtml = experience
        .map((exp) => {
            const dates = [exp.startDate, exp.endDate].filter(Boolean).join(" - ")
            const rightMeta = [exp.location, dates].filter(Boolean).join(" | ")
            const bulletsHtml = exp.bullets
                .map((b) => `<li>${escapeHtml(b)}</li>`)
                .join("")

            return `
            <article class="entry">
                <div class="entry-header">
                    <div class="entry-title-group">
                        <strong class="entry-title">${escapeHtml(exp.title)}</strong>
                        <span class="entry-sep">&mdash;</span>
                        <span class="entry-org">${escapeHtml(exp.company)}</span>
                    </div>
                    ${rightMeta ? `<span class="entry-meta">${escapeHtml(rightMeta)}</span>` : ""}
                </div>
                <ul class="bullet-list">${bulletsHtml}</ul>
            </article>`
        })
        .join("")

    return `
        <section class="section" data-section="experience">
            <h2 class="section-heading">${escapeHtml(headingTitle)}</h2>
            ${itemsHtml}
        </section>`
}

function renderProjectsSection(projects, headingTitle = "PROJECTS") {
    if (!projects || projects.length === 0) return ""

    const itemsHtml = projects
        .map((proj) => {
            const techLine =
                proj.technologies && proj.technologies.length > 0
                    ? `<div class="project-tech"><strong>Technologies:</strong> ${escapeHtml(proj.technologies.join(", "))}</div>`
                    : ""
            const bulletsHtml = proj.bullets
                .map((b) => `<li>${escapeHtml(b)}</li>`)
                .join("")

            return `
            <article class="entry">
                <div class="entry-header">
                    <div class="entry-title-group">
                        <strong class="entry-title">${escapeHtml(proj.name)}</strong>
                    </div>
                    ${proj.url ? `<span class="entry-meta">${escapeHtml(proj.url)}</span>` : ""}
                </div>
                ${techLine}
                <ul class="bullet-list">${bulletsHtml}</ul>
            </article>`
        })
        .join("")

    return `
        <section class="section" data-section="projects">
            <h2 class="section-heading">${escapeHtml(headingTitle)}</h2>
            ${itemsHtml}
        </section>`
}

function renderSkillsSection(skills, headingTitle = "TECHNICAL SKILLS") {
    if (!skills || skills.length === 0) return ""

    const rowsHtml = skills
        .map(
            (group) =>
                `<div class="skill-row"><strong>${escapeHtml(group.category)}:</strong> <span>${escapeHtml(group.items.join(", "))}</span></div>`
        )
        .join("")

    return `
        <section class="section" data-section="skills">
            <h2 class="section-heading">${escapeHtml(headingTitle)}</h2>
            <div class="skills-block">${rowsHtml}</div>
        </section>`
}

function renderEducationSection(education, headingTitle = "EDUCATION") {
    if (!education || education.length === 0) return ""

    const itemsHtml = education
        .map((edu) => {
            const metaParts = [edu.graduationYear, edu.cgpa ? `CGPA: ${edu.cgpa}` : ""].filter(Boolean)
            const courseworkHtml =
                edu.coursework && edu.coursework.length > 0
                    ? `<div class="edu-extra"><strong>Relevant Coursework:</strong> ${escapeHtml(edu.coursework.join(", "))}</div>`
                    : ""

            return `
            <article class="entry">
                <div class="entry-header">
                    <div class="entry-title-group">
                        <strong class="entry-title">${escapeHtml(edu.degree)}</strong>
                        <span class="entry-sep">&mdash;</span>
                        <span class="entry-org">${escapeHtml(edu.institution)}</span>
                    </div>
                    ${metaParts.length > 0 ? `<span class="entry-meta">${escapeHtml(metaParts.join(" | "))}</span>` : ""}
                </div>
                ${courseworkHtml}
            </article>`
        })
        .join("")

    return `
        <section class="section" data-section="education">
            <h2 class="section-heading">${escapeHtml(headingTitle)}</h2>
            ${itemsHtml}
        </section>`
}

function renderCertificationsSection(certifications, headingTitle = "CERTIFICATIONS") {
    if (!certifications || certifications.length === 0) return ""

    const itemsHtml = certifications
        .map((cert) => `<li>${escapeHtml(cert)}</li>`)
        .join("")

    return `
        <section class="section" data-section="certifications">
            <h2 class="section-heading">${escapeHtml(headingTitle)}</h2>
            <ul class="bullet-list">${itemsHtml}</ul>
        </section>`
}

/**
 * Renders a validated tailoredResume object into a single-column, ATS-safe A4 HTML document
 * honoring custom presentation settings and section ordering.
 */
function renderResumeHtml(resume, fitTierIndex = 0, styleConfig = DEFAULT_RESUME_STYLE) {
    const tierSpec = FIT_TIERS[Math.min(Math.max(0, fitTierIndex), FIT_TIERS.length - 1)]
    const data = applyFitTierContent(resume, tierSpec)
    const metrics = resolveStyleMetrics(tierSpec, styleConfig)
    const contactHtml = buildContactLine(data.candidate)
    const titles = resume?.sectionTitles || {}

    const sectionRenderers = {
        summary: () =>
            data.professionalSummary
                ? `
        <section class="section" data-section="summary">
            <h2 class="section-heading">${escapeHtml(titles.summary || "PROFESSIONAL SUMMARY")}</h2>
            <p class="summary-text">${escapeHtml(data.professionalSummary)}</p>
        </section>`
                : "",
        skills: () => renderSkillsSection(data.skills, titles.skills || "TECHNICAL SKILLS"),
        experience: () => renderExperienceSection(data.experience, titles.experience || "WORK EXPERIENCE"),
        projects: () => renderProjectsSection(data.projects, titles.projects || "PROJECTS"),
        education: () => renderEducationSection(data.education, titles.education || "EDUCATION"),
        certifications: () => renderCertificationsSection(data.certifications, titles.certifications || "CERTIFICATIONS")
    }

    const defaultOrderedKeys =
        data.sectionOrder === "experience_first"
            ? ["summary", "skills", "experience", "projects", "education", "certifications"]
            : ["summary", "skills", "projects", "experience", "education", "certifications"]

    const orderedKeys = Array.isArray(resume?.sectionLayout?.order) && resume.sectionLayout.order.length > 0
        ? resume.sectionLayout.order
        : defaultOrderedKeys

    const sectionsHtml = orderedKeys
        .map((key) => (sectionRenderers[key] ? sectionRenderers[key]() : ""))
        .join("")

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(data.candidate.fullName)} - Resume</title>
<style>
  @page {
    size: A4 portrait;
    margin: ${metrics.marginTopBottomMm}mm ${metrics.marginLeftRightMm}mm;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  html,
  body {
    width: 100%;
    background: #ffffff;
    color: #111827;
    font-family: ${metrics.fontCss};
    font-size: ${metrics.bodyPt}pt;
    line-height: ${metrics.lineHeight};
    -webkit-print-color-adjust: exact;
  }

  .resume-doc {
    width: 100%;
    background: #ffffff;
    color: #111827;
  }

  .resume-header {
    text-align: ${metrics.headerAlign};
    padding-bottom: ${Math.max(4, metrics.sectionGapPt - 2)}pt;
    border-bottom: 1.25pt solid #111827;
  }

  .candidate-name {
    font-size: ${metrics.namePt}pt;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: #111827;
    line-height: 1.15;
  }

  .candidate-headline {
    margin-top: 2pt;
    font-size: ${metrics.headlinePt}pt;
    font-weight: 600;
    color: #374151;
  }

  .candidate-contact {
    margin-top: 3pt;
    font-size: ${metrics.contactPt}pt;
    color: #374151;
    word-break: break-word;
  }

  .section {
    margin-top: ${metrics.sectionGapPt}pt;
  }

  .section-heading {
    font-size: ${metrics.sectionPt}pt;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: ${metrics.headingTextTransform};
    color: #111827;
    border-bottom: ${metrics.dividerCss};
    padding-bottom: 1.5pt;
    margin-bottom: ${Math.max(3, metrics.itemGapPt - 1)}pt;
  }

  .summary-text {
    color: #1f2937;
    text-align: left;
  }

  .skills-block {
    display: flex;
    flex-direction: column;
    gap: 2pt;
  }

  .skill-row {
    color: #1f2937;
  }

  .entry {
    margin-bottom: ${metrics.itemGapPt}pt;
  }

  .entry:last-child {
    margin-bottom: 0;
  }

  .entry-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10pt;
  }

  .entry-title-group {
    color: #111827;
  }

  .entry-title {
    font-weight: 700;
    color: #111827;
  }

  .entry-sep {
    margin-inline: 3pt;
    color: #4b5563;
  }

  .entry-org {
    color: #1f2937;
    font-weight: 600;
  }

  .entry-meta {
    color: #374151;
    font-size: ${Math.max(9, metrics.bodyPt - 0.4)}pt;
    text-align: right;
    max-width: 42%;
    overflow-wrap: anywhere;
    flex-shrink: 0;
  }

  .project-tech,
  .edu-extra {
    margin-top: 1.5pt;
    color: #374151;
    font-size: ${Math.max(9, metrics.bodyPt - 0.3)}pt;
  }

  .bullet-list {
    margin-top: 2pt;
    padding-left: 14pt;
    list-style-type: disc;
  }

  .bullet-list li {
    margin-bottom: ${metrics.bulletGapPt}pt;
    color: #1f2937;
  }

  .bullet-list li:last-child {
    margin-bottom: 0;
  }
</style>
</head>
<body>
  <main class="resume-doc">
    <header class="resume-header">
      <h1 class="candidate-name">${escapeHtml(data.candidate.fullName)}</h1>
      <div class="candidate-headline">${escapeHtml(data.candidate.headline)}</div>
      ${contactHtml ? `<div class="candidate-contact">${contactHtml}</div>` : ""}
    </header>
    ${sectionsHtml}
  </main>
</body>
</html>`
}

module.exports = {
    FIT_TIERS,
    escapeHtml,
    resolveStyleMetrics,
    filterVisibleResumeContent,
    applyFitTierContent,
    renderResumeHtml
}
