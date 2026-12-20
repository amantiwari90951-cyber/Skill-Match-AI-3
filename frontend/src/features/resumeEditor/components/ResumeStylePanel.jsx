import { RotateCcw, SlidersHorizontal } from "lucide-react";
import Button from "../../../components/Button";
import {
  DEFAULT_RESUME_STYLE,
  FONT_FAMILY_OPTIONS,
  SECTION_TITLES,
} from "../utils/resumeTargets";

/**
 * Presentation customization & hidden-content restoration panel.
 * Keeps formatting tokens separate from resume content and enforces ATS-safe bounds.
 */
export default function ResumeStylePanel({
  style,
  resume,
  onStyleChange,
  onResetStyle,
  onRestoreSection,
  onRestoreEntry,
}) {
  const merged = { ...DEFAULT_RESUME_STYLE, ...(style || {}) };
  const hiddenSections = resume?.sectionLayout?.hiddenSections || [];

  const hiddenEntries = [
    ...(resume?.skills || [])
      .filter((s) => s.hidden)
      .map((s) => ({ sectionKey: "skills", id: s.id, label: `Skills: ${s.category}` })),
    ...(resume?.experience || [])
      .filter((e) => e.hidden)
      .map((e) => ({ sectionKey: "experience", id: e.id, label: `${e.title} (${e.company})` })),
    ...(resume?.projects || [])
      .filter((p) => p.hidden)
      .map((p) => ({ sectionKey: "projects", id: p.id, label: `Project: ${p.name}` })),
    ...(resume?.education || [])
      .filter((ed) => ed.hidden)
      .map((ed) => ({ sectionKey: "education", id: ed.id, label: `${ed.degree}` })),
  ];

  return (
    <div className="re-panel-stack">
      <div className="re-panel-intro">
        <div className="re-panel-intro__head">
          <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
          <h3>Appearance &amp; ATS Layout</h3>
        </div>
        <p>
          Customize typography, spacing, and margins live while staying strictly single-column and
          ATS-readable (minimum 9pt body text).
        </p>
      </div>

      <div className="re-style-grid">
        <div className="re-field">
          <label htmlFor="style-font">ATS-Safe Font Family</label>
          <select
            id="style-font"
            value={merged.fontFamily}
            onChange={(e) => onStyleChange?.({ fontFamily: e.target.value })}
          >
            {FONT_FAMILY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="re-field">
          <div className="re-field__label-row">
            <label htmlFor="style-font-size">Body Font Size</label>
            <span>{Number(merged.bodyFontPt).toFixed(1)} pt</span>
          </div>
          <input
            id="style-font-size"
            type="range"
            min="9"
            max="11"
            step="0.2"
            value={merged.bodyFontPt}
            onChange={(e) => onStyleChange?.({ bodyFontPt: Number(e.target.value) })}
          />
        </div>

        <div className="re-field">
          <div className="re-field__label-row">
            <label htmlFor="style-line-height">Line Spacing</label>
            <span>{Number(merged.lineHeight).toFixed(2)}</span>
          </div>
          <input
            id="style-line-height"
            type="range"
            min="1.15"
            max="1.5"
            step="0.05"
            value={merged.lineHeight}
            onChange={(e) => onStyleChange?.({ lineHeight: Number(e.target.value) })}
          />
        </div>

        <div className="re-field-row-2">
          <div className="re-field">
            <label htmlFor="style-heading-scale">Heading Size</label>
            <select
              id="style-heading-scale"
              value={merged.headingScale}
              onChange={(e) => onStyleChange?.({ headingScale: e.target.value })}
            >
              <option value="compact">Compact</option>
              <option value="standard">Standard</option>
              <option value="prominent">Prominent</option>
            </select>
          </div>

          <div className="re-field">
            <label htmlFor="style-section-spacing">Section Spacing</label>
            <select
              id="style-section-spacing"
              value={merged.sectionSpacing}
              onChange={(e) => onStyleChange?.({ sectionSpacing: e.target.value })}
            >
              <option value="compact">Compact</option>
              <option value="standard">Standard</option>
              <option value="spacious">Spacious</option>
            </select>
          </div>
        </div>

        <div className="re-field-row-2">
          <div className="re-field">
            <label htmlFor="style-margins">Page Margins</label>
            <select
              id="style-margins"
              value={merged.marginPreset}
              onChange={(e) => onStyleChange?.({ marginPreset: e.target.value })}
            >
              <option value="narrow">Narrow (10mm)</option>
              <option value="standard">Standard (12–13mm)</option>
              <option value="wide">Wide (15–16mm)</option>
            </select>
          </div>

          <div className="re-field">
            <label htmlFor="style-divider">Section Dividers</label>
            <select
              id="style-divider"
              value={merged.dividerStyle}
              onChange={(e) => onStyleChange?.({ dividerStyle: e.target.value })}
            >
              <option value="rule">Crisp Line</option>
              <option value="subtle">Subtle Line</option>
              <option value="none">Minimal (No Line)</option>
            </select>
          </div>
        </div>

        <div className="re-field-row-2">
          <div className="re-field">
            <label htmlFor="style-heading-emphasis">Heading Style</label>
            <select
              id="style-heading-emphasis"
              value={merged.headingEmphasis}
              onChange={(e) => onStyleChange?.({ headingEmphasis: e.target.value })}
            >
              <option value="uppercase_bold">UPPERCASE BOLD</option>
              <option value="titlecase_bold">Title Case Bold</option>
            </select>
          </div>

          <div className="re-field">
            <label htmlFor="style-header-align">Header Alignment</label>
            <select
              id="style-header-align"
              value={merged.headerAlignment}
              onChange={(e) => onStyleChange?.({ headerAlignment: e.target.value })}
            >
              <option value="center">Centered</option>
              <option value="left">Left Aligned</option>
            </select>
          </div>
        </div>

        <label className="re-toggle-row">
          <input
            type="checkbox"
            checked={merged.enforceOnePage !== false}
            onChange={(e) => onStyleChange?.({ enforceOnePage: e.target.checked })}
          />
          <div>
            <strong>Strict 1-Page A4 Validation</strong>
            <span>Reject export if content overflows past a single readable A4 page.</span>
          </div>
        </label>

        <Button variant="ghost" size="sm" onClick={onResetStyle}>
          <RotateCcw size={14} aria-hidden="true" />
          Reset Appearance Defaults
        </Button>
      </div>

      {hiddenSections.length > 0 || hiddenEntries.length > 0 ? (
        <div className="re-hidden-box">
          <h4>Hidden Content (Restore)</h4>
          <div className="re-hidden-list">
            {hiddenSections.map((secKey) => (
              <div key={`hs-${secKey}`} className="re-hidden-item">
                <span>Section: {SECTION_TITLES[secKey] || secKey}</span>
                <Button variant="secondary" size="sm" onClick={() => onRestoreSection?.(secKey)}>
                  Restore
                </Button>
              </div>
            ))}
            {hiddenEntries.map((item) => (
              <div key={`he-${item.sectionKey}-${item.id}`} className="re-hidden-item">
                <span>{item.label}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onRestoreEntry?.(item.sectionKey, item.id)}
                >
                  Restore
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
