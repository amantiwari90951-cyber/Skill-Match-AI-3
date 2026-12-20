export const DEFAULT_RESUME_STYLE = {
  fontFamily: "Calibri",
  bodyFontPt: 10,
  headingScale: "standard",
  lineHeight: 1.35,
  sectionSpacing: "standard",
  marginPreset: "standard",
  headingEmphasis: "uppercase_bold",
  dividerStyle: "rule",
  headerAlignment: "center",
  enforceOnePage: true,
};

export const FONT_FAMILY_OPTIONS = [
  { value: "Calibri", label: "Calibri (Modern Sans)", css: "Calibri, Arial, Helvetica, sans-serif" },
  { value: "Arial", label: "Arial (Classic ATS)", css: "Arial, Helvetica, sans-serif" },
  { value: "Helvetica", label: "Helvetica (Clean Sans)", css: "Helvetica, Arial, sans-serif" },
  { value: "Georgia", label: "Georgia (Editorial Serif)", css: "Georgia, 'Times New Roman', serif" },
  { value: "Times New Roman", label: "Times New Roman (Traditional)", css: "'Times New Roman', Georgia, serif" },
];

export const SECTION_TITLES = {
  summary: "Professional Summary",
  skills: "Technical Skills",
  experience: "Work Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
};

export function getSectionHeadingTitle(resume, sectionKey) {
  return resume?.sectionTitles?.[sectionKey] || SECTION_TITLES[sectionKey] || sectionKey;
}

export function formatCandidateContactLine(candidate) {
  if (!candidate) return "";
  return [
    candidate.location,
    candidate.phone,
    candidate.email,
    candidate.linkedin,
    candidate.github,
    candidate.portfolio,
  ]
    .filter(Boolean)
    .join(" | ");
}

function parseCandidateContactLine(contactLine, previousCandidate = {}) {
  const tokens = String(contactLine || "")
    .split("|")
    .map((t) => t.trim())
    .filter(Boolean);

  const next = {
    ...previousCandidate,
    location: undefined,
    phone: undefined,
    email: undefined,
    linkedin: undefined,
    github: undefined,
    portfolio: undefined,
  };

  const extraLocationParts = [];
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (token.includes("@") && !next.email) {
      next.email = token;
    } else if (lower.includes("linkedin.com") && !next.linkedin) {
      next.linkedin = token;
    } else if (lower.includes("github.com") && !next.github) {
      next.github = token;
    } else if (/^https?:\/\//i.test(token) && !next.portfolio) {
      next.portfolio = token;
    } else if (!next.phone && /^[+\d][\d\s().-]{6,}$/.test(token)) {
      next.phone = token;
    } else {
      extraLocationParts.push(token);
    }
  }

  if (extraLocationParts.length > 0) {
    next.location = extraLocationParts.join(" | ");
  }

  return next;
}

export function computePreviewStyleVariables(style = DEFAULT_RESUME_STYLE) {
  const merged = { ...DEFAULT_RESUME_STYLE, ...(style || {}) };
  const fontOption =
    FONT_FAMILY_OPTIONS.find((f) => f.value === merged.fontFamily) || FONT_FAMILY_OPTIONS[0];

  const marginMap = {
    narrow: "9.5mm 10mm",
    standard: "11.5mm 13mm",
    wide: "14mm 16mm",
  };
  const spacingMap = {
    compact: { sectionGap: "6.5pt", itemGap: "4pt", bulletGap: "1.2pt" },
    standard: { sectionGap: "9pt", itemGap: "5.5pt", bulletGap: "2pt" },
    spacious: { sectionGap: "12pt", itemGap: "7pt", bulletGap: "2.8pt" },
  };
  const headingScaleMap = {
    compact: { namePt: "18pt", headlinePt: "10pt", sectionPt: "10.5pt" },
    standard: { namePt: "19.5pt", headlinePt: "10.5pt", sectionPt: "11pt" },
    prominent: { namePt: "21.5pt", headlinePt: "11pt", sectionPt: "11.8pt" },
  };

  const spacing = spacingMap[merged.sectionSpacing] || spacingMap.standard;
  const heading = headingScaleMap[merged.headingScale] || headingScaleMap.standard;
  const bodyPt = Math.min(11, Math.max(9, Number(merged.bodyFontPt || 10)));

  return {
    fontFamilyCss: fontOption.css,
    paddingCss: marginMap[merged.marginPreset] || marginMap.standard,
    namePt: heading.namePt,
    headlinePt: heading.headlinePt,
    contactPt: `${Math.max(9, +(bodyPt - 0.6).toFixed(1))}pt`,
    sectionPt: heading.sectionPt,
    bodyPt: `${bodyPt}pt`,
    lineHeight: Number(merged.lineHeight || 1.35),
    sectionGap: spacing.sectionGap,
    itemGap: spacing.itemGap,
    bulletGap: spacing.bulletGap,
    headingTransform: merged.headingEmphasis === "titlecase_bold" ? "none" : "uppercase",
    dividerBorder:
      merged.dividerStyle === "none"
        ? "none"
        : merged.dividerStyle === "subtle"
          ? "0.5pt solid #d1d5db"
          : "0.75pt solid #9ca3af",
    headerAlign: merged.headerAlignment === "left" ? "left" : "center",
  };
}

/**
 * Resolves the text value and surrounding context of any targetId across the whole resume page.
 */
export function resolveTargetDetails(resume, targetId) {
  if (!resume || !targetId) return null;

  if (targetId === "candidate.fullName") {
    return {
      targetId,
      sectionLabel: "Candidate Name",
      text: resume.candidate?.fullName || "",
      surroundingContext: resume.candidate?.headline || "",
    };
  }

  if (targetId === "candidate.headline") {
    return {
      targetId,
      sectionLabel: "Professional Headline",
      text: resume.candidate?.headline || "",
      surroundingContext: resume.professionalSummary || "",
    };
  }

  if (targetId === "candidate.contact") {
    return {
      targetId,
      sectionLabel: "Contact Information",
      text: formatCandidateContactLine(resume.candidate),
      surroundingContext: `${resume.candidate?.fullName || ""} — ${resume.candidate?.headline || ""}`,
    };
  }

  if (targetId.startsWith("sectionHeading:")) {
    const sectionKey = targetId.slice(15);
    return {
      targetId,
      sectionLabel: `Section Heading (${SECTION_TITLES[sectionKey] || sectionKey})`,
      text: getSectionHeadingTitle(resume, sectionKey),
      surroundingContext: `Section title for ${sectionKey}`,
    };
  }

  if (targetId === "summary") {
    return {
      targetId,
      sectionLabel: getSectionHeadingTitle(resume, "summary"),
      text: resume.professionalSummary || "",
      surroundingContext: `Headline: ${resume.candidate?.headline || ""}`,
    };
  }

  if (targetId.startsWith("skillsCategory:")) {
    const id = targetId.slice(15);
    const group = (resume.skills || []).find((g) => g.id === id);
    if (!group) return null;
    return {
      targetId,
      sectionLabel: "Skill Category Label",
      text: group.category || "",
      surroundingContext: `Skills in group: ${(group.items || []).join(", ")}`,
    };
  }

  if (targetId.startsWith("skills:")) {
    const id = targetId.slice(7);
    const group = (resume.skills || []).find((g) => g.id === id);
    if (!group) return null;
    return {
      targetId,
      sectionLabel: `Technical Skills (${group.category})`,
      text: (group.items || []).join(", "),
      surroundingContext: `Skill category: ${group.category}`,
    };
  }

  if (targetId.startsWith("exp:")) {
    const [, expId, field, rawIdx] = targetId.split(":");
    const exp = (resume.experience || []).find((e) => e.id === expId);
    if (!exp) return null;
    if (field === "bullet") {
      const idx = Number(rawIdx);
      if (Number.isNaN(idx) || idx < 0 || idx >= (exp.bullets || []).length) return null;
      return {
        targetId,
        sectionLabel: `Work Experience (${exp.title} — ${exp.company})`,
        text: exp.bullets[idx],
        surroundingContext: `Role: ${exp.title} at ${exp.company}. Other bullets: ${exp.bullets
          .filter((_, i) => i !== idx)
          .join(" | ")}`,
      };
    }
    if (field === "meta") {
      const dates = [exp.startDate, exp.endDate].filter(Boolean).join(" - ");
      return {
        targetId,
        sectionLabel: `Experience Dates & Location (${exp.company})`,
        text: [exp.location, dates].filter(Boolean).join(" | "),
        surroundingContext: `${exp.title} — ${exp.company}`,
      };
    }
    if (field === "title" || field === "company") {
      return {
        targetId,
        sectionLabel: `Work Experience (${exp.company})`,
        text: exp[field] || "",
        surroundingContext: `${exp.title} at ${exp.company}`,
      };
    }
  }

  if (targetId.startsWith("proj:")) {
    const [, projId, field, rawIdx] = targetId.split(":");
    const proj = (resume.projects || []).find((p) => p.id === projId);
    if (!proj) return null;
    if (field === "bullet") {
      const idx = Number(rawIdx);
      if (Number.isNaN(idx) || idx < 0 || idx >= (proj.bullets || []).length) return null;
      return {
        targetId,
        sectionLabel: `Project (${proj.name})`,
        text: proj.bullets[idx],
        surroundingContext: `Project: ${proj.name} (${(proj.technologies || []).join(", ")}). Other bullets: ${proj.bullets
          .filter((_, i) => i !== idx)
          .join(" | ")}`,
      };
    }
    if (field === "name" || field === "url") {
      return {
        targetId,
        sectionLabel: field === "url" ? `Project Link (${proj.name})` : "Project Title",
        text: proj[field] || "",
        surroundingContext: `Project: ${proj.name} | Technologies: ${(proj.technologies || []).join(", ")}`,
      };
    }
    if (field === "technologies") {
      return {
        targetId,
        sectionLabel: `Project Technologies (${proj.name})`,
        text: (proj.technologies || []).join(", "),
        surroundingContext: `Project: ${proj.name}`,
      };
    }
  }

  if (targetId.startsWith("edu:")) {
    const [, eduId, field] = targetId.split(":");
    const edu = (resume.education || []).find((e) => e.id === eduId);
    if (!edu) return null;
    if (field === "meta") {
      return {
        targetId,
        sectionLabel: `Education Details (${edu.degree})`,
        text: [edu.graduationYear, edu.cgpa ? `CGPA: ${edu.cgpa}` : ""].filter(Boolean).join(" | "),
        surroundingContext: `${edu.degree} — ${edu.institution}`,
      };
    }
    if (field === "coursework") {
      return {
        targetId,
        sectionLabel: `Coursework (${edu.degree})`,
        text: (edu.coursework || []).join(", "),
        surroundingContext: `${edu.degree} — ${edu.institution}`,
      };
    }
    return {
      targetId,
      sectionLabel: "Education",
      text: edu[field] || "",
      surroundingContext: `${edu.degree} — ${edu.institution}`,
    };
  }

  if (targetId.startsWith("cert:")) {
    const idx = Number(targetId.slice(5));
    if (Number.isNaN(idx) || idx < 0 || idx >= (resume.certifications || []).length) return null;
    return {
      targetId,
      sectionLabel: getSectionHeadingTitle(resume, "certifications"),
      text: resume.certifications[idx],
      surroundingContext: "",
    };
  }

  return null;
}

/**
 * Immutably applies a text replacement to any targetId across the whole resume page.
 */
export function applyTargetReplacement(resume, targetId, nextText) {
  if (!resume || !targetId) return resume;
  const trimmed = String(nextText ?? "").trim();
  if (!trimmed) return resume;

  if (targetId === "candidate.fullName") {
    return { ...resume, candidate: { ...resume.candidate, fullName: trimmed } };
  }
  if (targetId === "candidate.headline") {
    return { ...resume, candidate: { ...resume.candidate, headline: trimmed } };
  }
  if (targetId === "candidate.contact") {
    return { ...resume, candidate: parseCandidateContactLine(trimmed, resume.candidate) };
  }
  if (targetId.startsWith("sectionHeading:")) {
    const sectionKey = targetId.slice(15);
    return {
      ...resume,
      sectionTitles: {
        ...SECTION_TITLES,
        ...(resume.sectionTitles || {}),
        [sectionKey]: trimmed,
      },
    };
  }
  if (targetId === "summary") {
    return { ...resume, professionalSummary: trimmed };
  }

  if (targetId.startsWith("skillsCategory:")) {
    const id = targetId.slice(15);
    return {
      ...resume,
      skills: (resume.skills || []).map((g) => (g.id === id ? { ...g, category: trimmed } : g)),
    };
  }

  if (targetId.startsWith("skills:")) {
    const id = targetId.slice(7);
    const items = trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return resume;
    return {
      ...resume,
      skills: (resume.skills || []).map((g) => (g.id === id ? { ...g, items } : g)),
    };
  }

  if (targetId.startsWith("exp:")) {
    const [, expId, field, rawIdx] = targetId.split(":");
    return {
      ...resume,
      experience: (resume.experience || []).map((exp) => {
        if (exp.id !== expId) return exp;
        if (field === "bullet") {
          const idx = Number(rawIdx);
          return {
            ...exp,
            bullets: (exp.bullets || []).map((b, i) => (i === idx ? trimmed : b)),
          };
        }
        if (field === "meta") {
          const parts = trimmed.split("|").map((p) => p.trim()).filter(Boolean);
          let location = exp.location;
          let startDate = exp.startDate;
          let endDate = exp.endDate;
          if (parts.length === 1) {
            if (parts[0].includes("-") || /\d{4}/.test(parts[0])) {
              const [s, e] = parts[0].split(/\s*-\s*/);
              startDate = s || undefined;
              endDate = e || undefined;
            } else {
              location = parts[0];
            }
          } else if (parts.length >= 2) {
            location = parts[0];
            const [s, e] = parts.slice(1).join(" ").split(/\s*-\s*/);
            startDate = s || undefined;
            endDate = e || undefined;
          }
          return { ...exp, location, startDate, endDate };
        }
        return { ...exp, [field]: trimmed };
      }),
    };
  }

  if (targetId.startsWith("proj:")) {
    const [, projId, field, rawIdx] = targetId.split(":");
    return {
      ...resume,
      projects: (resume.projects || []).map((proj) => {
        if (proj.id !== projId) return proj;
        if (field === "bullet") {
          const idx = Number(rawIdx);
          return {
            ...proj,
            bullets: (proj.bullets || []).map((b, i) => (i === idx ? trimmed : b)),
          };
        }
        if (field === "technologies") {
          return {
            ...proj,
            technologies: trimmed
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean),
          };
        }
        return { ...proj, [field]: trimmed };
      }),
    };
  }

  if (targetId.startsWith("edu:")) {
    const [, eduId, field] = targetId.split(":");
    return {
      ...resume,
      education: (resume.education || []).map((edu) => {
        if (edu.id !== eduId) return edu;
        if (field === "meta") {
          const parts = trimmed.split("|").map((p) => p.trim()).filter(Boolean);
          let graduationYear = edu.graduationYear;
          let cgpa = edu.cgpa;
          for (const p of parts) {
            if (/cgpa|gpa/i.test(p)) {
              cgpa = p.replace(/^(?:cgpa|gpa)\s*:?\s*/i, "").trim();
            } else {
              graduationYear = p;
            }
          }
          return { ...edu, graduationYear, cgpa };
        }
        if (field === "coursework") {
          return {
            ...edu,
            coursework: trimmed
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean),
          };
        }
        return { ...edu, [field]: trimmed };
      }),
    };
  }

  if (targetId.startsWith("cert:")) {
    const idx = Number(targetId.slice(5));
    return {
      ...resume,
      certifications: (resume.certifications || []).map((c, i) => (i === idx ? trimmed : c)),
    };
  }

  return resume;
}

export function moveArrayItem(arr, index, direction) {
  const targetIdx = index + direction;
  if (!Array.isArray(arr) || index < 0 || targetIdx < 0 || targetIdx >= arr.length) return arr;
  const copy = [...arr];
  const [moved] = copy.splice(index, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

export function moveSectionInResume(resume, sectionKey, direction) {
  const currentOrder = resume?.sectionLayout?.order || [
    "summary",
    "skills",
    "projects",
    "experience",
    "education",
    "certifications",
  ];
  const idx = currentOrder.indexOf(sectionKey);
  const nextOrder = moveArrayItem(currentOrder, idx, direction);
  return {
    ...resume,
    sectionLayout: {
      ...(resume.sectionLayout || {}),
      order: nextOrder,
    },
  };
}

export function toggleSectionHiddenInResume(resume, sectionKey, forceHidden = null) {
  const currentHidden = new Set(resume?.sectionLayout?.hiddenSections || []);
  const nextHidden =
    forceHidden === null ? !currentHidden.has(sectionKey) : Boolean(forceHidden);
  if (nextHidden) {
    currentHidden.add(sectionKey);
  } else {
    currentHidden.delete(sectionKey);
  }
  return {
    ...resume,
    sectionLayout: {
      order: resume?.sectionLayout?.order || [
        "summary",
        "skills",
        "projects",
        "experience",
        "education",
        "certifications",
      ],
      hiddenSections: Array.from(currentHidden),
    },
  };
}

export function moveEntryInSection(resume, sectionKey, entryId, direction) {
  const list = resume?.[sectionKey];
  if (!Array.isArray(list)) return resume;
  const idx = list.findIndex((item) => item.id === entryId);
  if (idx === -1) return resume;
  return {
    ...resume,
    [sectionKey]: moveArrayItem(list, idx, direction),
  };
}

export function toggleEntryHiddenInSection(resume, sectionKey, entryId, forceHidden = null) {
  const list = resume?.[sectionKey];
  if (!Array.isArray(list)) return resume;
  return {
    ...resume,
    [sectionKey]: list.map((item) =>
      item.id === entryId
        ? { ...item, hidden: forceHidden === null ? !item.hidden : Boolean(forceHidden) }
        : item
    ),
  };
}

export function deleteEntryFromSection(resume, sectionKey, entryId) {
  const list = resume?.[sectionKey];
  if (!Array.isArray(list)) return resume;
  if (sectionKey === "skills" && list.length <= 1) return resume;
  return {
    ...resume,
    [sectionKey]: list.filter((item) => item.id !== entryId),
  };
}

export function deleteBulletFromEntry(resume, sectionKey, entryId, bulletIndex) {
  const list = resume?.[sectionKey];
  if (!Array.isArray(list)) return resume;
  return {
    ...resume,
    [sectionKey]: list.map((item) => {
      if (item.id !== entryId || (item.bullets || []).length <= 1) return item;
      return {
        ...item,
        bullets: item.bullets.filter((_, idx) => idx !== bulletIndex),
      };
    }),
  };
}

export function moveBulletInEntry(resume, sectionKey, entryId, bulletIndex, direction) {
  const list = resume?.[sectionKey];
  if (!Array.isArray(list)) return resume;
  return {
    ...resume,
    [sectionKey]: list.map((item) => {
      if (item.id !== entryId) return item;
      return {
        ...item,
        bullets: moveArrayItem(item.bullets || [], bulletIndex, direction),
      };
    }),
  };
}
