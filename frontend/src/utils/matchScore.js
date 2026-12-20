/**
 * Safely parses and clamps any match score input (number or string like "15%") to [0, 100].
 */
export function normalizeMatchScore(rawScore) {
  if (rawScore === null || rawScore === undefined || rawScore === "") {
    return { score: 0, isValid: false };
  }

  let numeric;
  if (typeof rawScore === "number") {
    numeric = rawScore;
  } else if (typeof rawScore === "string") {
    const cleaned = rawScore.trim().replace(/%$/, "").trim();
    numeric = cleaned === "" ? Number.NaN : Number(cleaned);
  } else {
    numeric = Number.NaN;
  }

  if (!Number.isFinite(numeric)) {
    return { score: 0, isValid: false };
  }

  const clamped = Math.max(0, Math.min(100, Math.round(numeric)));
  return { score: clamped, isValid: true };
}

/**
 * Dynamically classifies a 0-100 match score into status label, semantic color class, and guidance text.
 * - 80-100: Strong Match (green)
 * - 60-79:  Good Match (blue)
 * - 40-59:  Partial Match (yellow)
 * - 20-39:  Weak Match (orange)
 * - 0-19:   Very Low Match (red)
 */
export function getMatchStatusInfo(rawScore) {
  const { score, isValid } = normalizeMatchScore(rawScore);

  if (!isValid) {
    return {
      score: 0,
      isValid: false,
      key: "very-low",
      label: "Very Low Match",
      colorName: "red",
      colorHex: "#f87171",
      description: "Score unavailable or invalid — review the skill gaps and roadmap below.",
    };
  }

  if (score >= 80) {
    return {
      score,
      isValid: true,
      key: "strong",
      label: "Strong Match",
      colorName: "green",
      colorHex: "#5cd989",
      description: "Strong match — focus on system nuances, edge cases, and clear storytelling.",
    };
  }

  if (score >= 60) {
    return {
      score,
      isValid: true,
      key: "good",
      label: "Good Match",
      colorName: "blue",
      colorHex: "#60a5fa",
      description: "Good match — closing a few priority skill gaps will boost your odds.",
    };
  }

  if (score >= 40) {
    return {
      score,
      isValid: true,
      key: "partial",
      label: "Partial Match",
      colorName: "yellow",
      colorHex: "#facc15",
      description: "Partial match — prioritize the missing core requirements in your study roadmap.",
    };
  }

  if (score >= 20) {
    return {
      score,
      isValid: true,
      key: "weak",
      label: "Weak Match",
      colorName: "orange",
      colorHex: "#fb923c",
      description: "Weak match — build targeted project evidence for the critical gaps before applying.",
    };
  }

  return {
    score,
    isValid: true,
    key: "very-low",
    label: "Very Low Match",
    colorName: "red",
    colorHex: "#f87171",
    description: "Very low match — major skill gaps exist for this role; focus on fundamentals first.",
  };
}
