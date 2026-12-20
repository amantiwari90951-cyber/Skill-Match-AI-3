import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  EyeOff,
  Loader2,
  Maximize2,
  Minimize2,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import {
  applyTargetReplacement,
  computePreviewStyleVariables,
  deleteBulletFromEntry,
  deleteEntryFromSection,
  formatCandidateContactLine,
  getSectionHeadingTitle,
  moveBulletInEntry,
  moveEntryInSection,
  moveSectionInResume,
  resolveTargetDetails,
  toggleEntryHiddenInSection,
  toggleSectionHiddenInResume,
} from "../utils/resumeTargets";

function getClosestTargetElement(node, paperEl) {
  if (!node || !paperEl) return null;
  const el = node.nodeType === 1 ? node : node.parentElement;
  const targetEl = el?.closest?.("[data-target-id]");
  return targetEl && paperEl.contains(targetEl) ? targetEl : null;
}

/**
 * Resolves the best matching [data-target-id] element inside the A4 sheet for any mouse/keyboard Range,
 * including selections where the user drags slightly outside node boundaries or across elements.
 */
function resolveTargetElementFromRange(paperEl, range) {
  if (!paperEl || !range) return null;

  const startTarget = getClosestTargetElement(range.startContainer, paperEl);
  const endTarget = getClosestTargetElement(range.endContainer, paperEl);

  if (startTarget && (!endTarget || startTarget === endTarget)) {
    return startTarget;
  }

  const allTargets = Array.from(paperEl.querySelectorAll("[data-target-id]"));
  let bestEl = null;
  let bestOverlapLen = 0;

  for (const el of allTargets) {
    try {
      if (!range.intersectsNode(el)) continue
    } catch {
      continue
    }

    // Measure actual character intersection so boundary-touching nodes don't win over main selection
    try {
      const elRange = document.createRange();
      elRange.selectNodeContents(el);
      if (range.compareBoundaryPoints(Range.START_TO_START, elRange) > 0) {
        elRange.setStart(range.startContainer, range.startOffset);
      }
      if (range.compareBoundaryPoints(Range.END_TO_END, elRange) < 0) {
        elRange.setEnd(range.endContainer, range.endOffset);
      }
      const overlapText = elRange.toString().replace(/\s+/g, " ").trim();
      if (overlapText.length > bestOverlapLen) {
        bestOverlapLen = overlapText.length;
        bestEl = el;
      }
    } catch {
      if (!bestEl) bestEl = el;
    }
  }

  return bestEl || startTarget || endTarget;
}

/**
 * Interactive A4 live resume document where every section, heading, header line, skill group,
 * experience/project entry, education item, and certification can be directly edited or mouse-selected for AI.
 */
export default function ResumeDocumentCanvas({
  resume,
  style,
  pendingReview,
  aiBusy,
  onCommitChange,
  onSelectForAi,
  onQuickAiInstruction,
  onSwitchSidebarTab,
  onApplySuggestion,
  onRejectSuggestion,
}) {
  const paperRef = useRef(null);
  const [activeTargetId, setActiveTargetId] = useState(null);
  const [editingTargetId, setEditingTargetId] = useState(null);
  const [draftText, setDraftText] = useState("");
  const [selectionPopover, setSelectionPopover] = useState(null); // { targetId, selectedText, top, left }

  const activeSuggestion =
    pendingReview && pendingReview.items?.length > 0
      ? pendingReview.items[pendingReview.activeIndex]
      : null;

  const vars = computePreviewStyleVariables(style);
  const hiddenSections = new Set(resume?.sectionLayout?.hiddenSections || []);
  const orderedSections = resume?.sectionLayout?.order || [
    "summary",
    "skills",
    "projects",
    "experience",
    "education",
    "certifications",
  ];

  const handleCaptureSelection = useCallback(() => {
    if (editingTargetId) return;
    const paperEl = paperRef.current;
    const sel = window.getSelection();
    if (!paperEl || !sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSelectionPopover(null);
      return;
    }

    const selectedText = sel.toString().replace(/\s+/g, " ").trim();
    if (selectedText.length < 2) {
      setSelectionPopover(null);
      return;
    }

    const range = sel.getRangeAt(0);
    const commonEl =
      range.commonAncestorContainer?.nodeType === 1
        ? range.commonAncestorContainer
        : range.commonAncestorContainer?.parentElement;

    const insidePaper =
      paperEl.contains(commonEl) ||
      Boolean(getClosestTargetElement(range.startContainer, paperEl)) ||
      Boolean(getClosestTargetElement(range.endContainer, paperEl));

    if (!insidePaper) {
      return;
    }

    const targetEl = resolveTargetElementFromRange(paperEl, range);
    if (!targetEl) {
      setSelectionPopover(null);
      return;
    }

    const targetId = targetEl.getAttribute("data-target-id");
    const rect = range.getBoundingClientRect();
    const paperRect = paperEl.getBoundingClientRect();

    const safeTop = rect.height > 0 ? Math.max(8, rect.top - paperRect.top - 44) : 12;
    const safeLeft =
      rect.width > 0
        ? Math.min(Math.max(12, rect.left - paperRect.left + rect.width / 2 - 95), Math.max(12, paperRect.width - 220))
        : 16;

    setSelectionPopover({
      targetId,
      selectedText,
      top: safeTop,
      left: safeLeft,
    });

    // Sync highlighted text straight into the AI Writing Assistant panel immediately without stealing focus
    onSelectForAi?.(targetId, selectedText);
  }, [editingTargetId, onSelectForAi]);

  useEffect(() => {
    const handleWindowMouseUp = (e) => {
      // Ignore clicks on the floating popover or sidebar inputs
      if (e.target?.closest?.(".re-selection-popover") || e.target?.closest?.(".re-sidebar")) {
        return;
      }
      window.requestAnimationFrame(() => {
        handleCaptureSelection();
      });
    };

    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) {
        setSelectionPopover(null);
      }
    };

    const handleGlobalMouseDown = (e) => {
      if (!paperRef.current?.contains(e.target) && !e.target?.closest?.(".re-selection-popover")) {
        setSelectionPopover(null);
      }
    };

    window.addEventListener("mouseup", handleWindowMouseUp);
    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("mousedown", handleGlobalMouseDown);
    return () => {
      window.removeEventListener("mouseup", handleWindowMouseUp);
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("mousedown", handleGlobalMouseDown);
    };
  }, [handleCaptureSelection]);

  const startInlineEdit = (targetId) => {
    const info = resolveTargetDetails(resume, targetId);
    if (!info) return;
    setSelectionPopover(null);
    window.getSelection()?.removeAllRanges();
    setActiveTargetId(targetId);
    setEditingTargetId(targetId);
    setDraftText(info.text);
  };

  const commitInlineEdit = () => {
    if (!editingTargetId) return;
    const trimmed = draftText.trim();
    const info = resolveTargetDetails(resume, editingTargetId);
    if (trimmed && info && trimmed !== info.text) {
      const next = applyTargetReplacement(resume, editingTargetId, trimmed);
      onCommitChange?.(next, null, `Edited ${info.sectionLabel}`);
    }
    setEditingTargetId(null);
    setDraftText("");
  };

  const cancelInlineEdit = () => {
    setEditingTargetId(null);
    setDraftText("");
  };

  const triggerAskAiFromTarget = (targetId, customSelectedText = null, autoInstruction = null) => {
    setSelectionPopover(null);
    const ok = onSelectForAi?.(targetId, customSelectedText);
    if (!ok) return;
    onSwitchSidebarTab?.("ai");
    if (autoInstruction) {
      const details = resolveTargetDetails(resume, targetId);
      if (details) {
        onQuickAiInstruction?.(autoInstruction, {
          targetId,
          sectionLabel: details.sectionLabel,
          originalText: details.text,
          selectedText: customSelectedText || details.text,
          surroundingContext: details.surroundingContext,
        });
      }
    } else {
      window.setTimeout(() => {
        document.getElementById("re-ai-prompt")?.focus();
      }, 40);
    }
  };

  const hasActiveTextSelection = () => {
    const sel = window.getSelection();
    return Boolean(sel && !sel.isCollapsed && sel.toString().trim().length >= 2);
  };

  const renderEditableBlock = ({
    targetId,
    text,
    multiline = false,
    className = "",
    asTag = "div",
    inlineWrapper = false,
    customStyle = undefined,
    extraActions = null,
    hideAiButtons = false,
  }) => {
    const isEditing = editingTargetId === targetId;
    const isActive = activeTargetId === targetId;
    const isSuggestedTarget = activeSuggestion?.targetId === targetId;
    const Tag = asTag;

    const handleNodeClick = (e) => {
      e.stopPropagation();
      // Never pop the entry toolbar over a user's active mouse text drag selection
      if (hasActiveTextSelection()) {
        return;
      }
      if (!isEditing) {
        setActiveTargetId(targetId);
      }
    };

    const WrapperTag = inlineWrapper ? "span" : "div";

    return (
      <WrapperTag
        className={`re-editable-node ${inlineWrapper ? "re-editable-node--inline" : ""} ${
          isActive ? "is-active" : ""
        } ${isSuggestedTarget ? "is-suggested" : ""}`}
        onClick={handleNodeClick}
      >
        {isEditing ? (
          <div className="re-inline-editor" onClick={(e) => e.stopPropagation()}>
            {multiline ? (
              <textarea
                autoFocus
                rows={3}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    commitInlineEdit();
                  } else if (e.key === "Escape") {
                    cancelInlineEdit();
                  }
                }}
              />
            ) : (
              <input
                type="text"
                autoFocus
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitInlineEdit();
                  } else if (e.key === "Escape") {
                    cancelInlineEdit();
                  }
                }}
              />
            )}
            <div className="re-inline-editor__actions">
              <button type="button" className="re-inline-btn re-inline-btn--save" onClick={commitInlineEdit}>
                <Check size={13} /> Save
              </button>
              <button type="button" className="re-inline-btn" onClick={cancelInlineEdit}>
                <X size={13} /> Cancel
              </button>
            </div>
          </div>
        ) : isSuggestedTarget ? (
          <div className="re-diff-box" data-target-id={targetId}>
            <div className="re-diff-box__old">
              <span>Current:</span> {activeSuggestion.originalText}
            </div>
            <div className="re-diff-box__new">
              <span>Proposed ({activeSuggestion.label || "AI"}):</span>{" "}
              {activeSuggestion.proposedText}
            </div>
            <div className="re-diff-box__actions">
              <button type="button" className="re-diff-apply" onClick={onApplySuggestion}>
                <Check size={12} /> Apply Change
              </button>
              <button type="button" className="re-diff-reject" onClick={onRejectSuggestion}>
                <X size={12} /> Reject
              </button>
            </div>
          </div>
        ) : (
          <Tag
            className={className}
            style={customStyle}
            data-target-id={targetId}
            onDoubleClick={(e) => {
              e.stopPropagation();
              startInlineEdit(targetId);
            }}
          >
            {text}
          </Tag>
        )}

        {isActive && !isEditing && !isSuggestedTarget ? (
          <div
            className="re-node-toolbar"
            role="toolbar"
            aria-label="Entry actions"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" onClick={() => startInlineEdit(targetId)} title="Edit inline">
              <Edit3 size={12} /> Edit
            </button>
            {!hideAiButtons ? (
              <>
                <button type="button" onClick={() => triggerAskAiFromTarget(targetId)} disabled={aiBusy}>
                  <Sparkles size={12} /> Ask AI
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() =>
                    triggerAskAiFromTarget(
                      targetId,
                      null,
                      "Improve wording, action verbs, and recruiter clarity without inventing any facts."
                    )
                  }
                >
                  <Wand2 size={12} /> Improve
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() =>
                    triggerAskAiFromTarget(
                      targetId,
                      null,
                      "Shorten concisely while retaining technical accuracy."
                    )
                  }
                >
                  <Minimize2 size={12} /> Shorten
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() =>
                    triggerAskAiFromTarget(
                      targetId,
                      null,
                      "Expand slightly using ONLY the existing factual details without adding fabricated metrics or tools."
                    )
                  }
                >
                  <Maximize2 size={12} /> Expand
                </button>
              </>
            ) : null}
            {extraActions}
          </div>
        ) : null}
      </WrapperTag>
    );
  };

  const renderSectionChrome = (sectionKey, idx, bodyNode) => {
    if (hiddenSections.has(sectionKey)) return null;
    const headingText = getSectionHeadingTitle(resume, sectionKey);
    return (
      <section
        key={sectionKey}
        className="re-a4-section"
        style={{ marginTop: vars.sectionGap }}
        data-section={sectionKey}
      >
        <div
          className="re-a4-section__heading-row"
          style={{ borderBottom: vars.dividerBorder }}
        >
          <div className="re-a4-section__heading-editable">
            {renderEditableBlock({
              targetId: `sectionHeading:${sectionKey}`,
              text: headingText,
              className: "re-a4-section__heading",
              asTag: "h2",
              customStyle: {
                fontSize: vars.sectionPt,
                textTransform: vars.headingTransform,
              },
            })}
          </div>
          <div className="re-section-tools" aria-label={`${headingText} layout controls`}>
            <button
              type="button"
              disabled={idx === 0}
              onClick={() =>
                onCommitChange?.(moveSectionInResume(resume, sectionKey, -1), null, `Move ${sectionKey} up`)
              }
              title="Move section up"
              aria-label={`Move ${headingText} section up`}
            >
              <ArrowUp size={12} />
            </button>
            <button
              type="button"
              disabled={idx === orderedSections.length - 1}
              onClick={() =>
                onCommitChange?.(moveSectionInResume(resume, sectionKey, 1), null, `Move ${sectionKey} down`)
              }
              title="Move section down"
              aria-label={`Move ${headingText} section down`}
            >
              <ArrowDown size={12} />
            </button>
            <button
              type="button"
              onClick={() =>
                onCommitChange?.(
                  toggleSectionHiddenInResume(resume, sectionKey, true),
                  null,
                  `Hide ${sectionKey} section`
                )
              }
              title="Hide section (can restore later)"
              aria-label={`Hide ${headingText} section`}
            >
              <EyeOff size={12} />
            </button>
          </div>
        </div>
        {bodyNode}
      </section>
    );
  };

  const renderSectionByKey = (sectionKey, idx) => {
    if (sectionKey === "summary") {
      if (!resume.professionalSummary) return null;
      return renderSectionChrome(
        "summary",
        idx,
        renderEditableBlock({
          targetId: "summary",
          text: resume.professionalSummary,
          multiline: true,
          className: "re-a4-summary",
          asTag: "p",
        })
      );
    }

    if (sectionKey === "skills") {
      const visibleSkills = (resume.skills || []).filter((s) => !s.hidden);
      if (visibleSkills.length === 0) return null;
      return renderSectionChrome(
        "skills",
        idx,
        <div className="re-a4-skills">
          {visibleSkills.map((group, gIdx) => (
            <div key={group.id} className="re-a4-skill-row">
              {renderEditableBlock({
                targetId: `skillsCategory:${group.id}`,
                text: `${group.category}:`,
                asTag: "strong",
                inlineWrapper: true,
              })}{" "}
              {renderEditableBlock({
                targetId: `skills:${group.id}`,
                text: (group.items || []).join(", "),
                asTag: "span",
                inlineWrapper: true,
                extraActions: (
                  <>
                    <button
                      type="button"
                      disabled={gIdx === 0}
                      onClick={() =>
                        onCommitChange?.(moveEntryInSection(resume, "skills", group.id, -1), null, "Reorder skills")
                      }
                      title="Move skill group up"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onCommitChange?.(toggleEntryHiddenInSection(resume, "skills", group.id, true), null, "Hide skill group")
                      }
                      title="Hide skill group"
                    >
                      <EyeOff size={12} />
                    </button>
                  </>
                ),
              })}
            </div>
          ))}
        </div>
      );
    }

    if (sectionKey === "experience") {
      const visibleExp = (resume.experience || []).filter((e) => !e.hidden);
      if (visibleExp.length === 0) return null;
      return renderSectionChrome(
        "experience",
        idx,
        <div className="re-a4-entries">
          {visibleExp.map((exp, eIdx) => {
            const meta = [exp.location, [exp.startDate, exp.endDate].filter(Boolean).join(" - ")]
              .filter(Boolean)
              .join(" | ");
            return (
              <article key={exp.id} className="re-a4-entry" style={{ marginBottom: vars.itemGap }}>
                <div className="re-a4-entry__head">
                  <div className="re-a4-entry__title-inline">
                    {renderEditableBlock({
                      targetId: `exp:${exp.id}:title`,
                      text: exp.title,
                      asTag: "strong",
                      inlineWrapper: true,
                    })}
                    <span> &mdash; </span>
                    {renderEditableBlock({
                      targetId: `exp:${exp.id}:company`,
                      text: exp.company,
                      asTag: "span",
                      inlineWrapper: true,
                    })}
                  </div>
                  <div className="re-a4-entry__meta-tools">
                    {meta
                      ? renderEditableBlock({
                          targetId: `exp:${exp.id}:meta`,
                          text: meta,
                          asTag: "span",
                          className: "re-a4-entry__meta",
                          inlineWrapper: true,
                        })
                      : null}
                    <div className="re-entry-mini-actions">
                      <button
                        type="button"
                        disabled={eIdx === 0}
                        onClick={() =>
                          onCommitChange?.(moveEntryInSection(resume, "experience", exp.id, -1), null, "Move role up")
                        }
                        title="Move entry up"
                      >
                        <ArrowUp size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onCommitChange?.(toggleEntryHiddenInSection(resume, "experience", exp.id, true), null, "Hide role")
                        }
                        title="Hide entry"
                      >
                        <EyeOff size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onCommitChange?.(deleteEntryFromSection(resume, "experience", exp.id), null, "Delete role")
                        }
                        title="Delete entry"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                </div>
                <ul className="re-a4-bullets">
                  {(exp.bullets || []).map((bullet, bIdx) => (
                    <li key={`${exp.id}-b-${bIdx}`} style={{ marginBottom: vars.bulletGap }}>
                      {renderEditableBlock({
                        targetId: `exp:${exp.id}:bullet:${bIdx}`,
                        text: bullet,
                        multiline: true,
                        asTag: "span",
                        extraActions: (
                          <>
                            <button
                              type="button"
                              disabled={bIdx === 0}
                              onClick={() =>
                                onCommitChange?.(
                                  moveBulletInEntry(resume, "experience", exp.id, bIdx, -1),
                                  null,
                                  "Move bullet up"
                                )
                              }
                              title="Move bullet up"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={(exp.bullets || []).length <= 1}
                              onClick={() =>
                                onCommitChange?.(
                                  deleteBulletFromEntry(resume, "experience", exp.id, bIdx),
                                  null,
                                  "Delete bullet"
                                )
                              }
                              title="Delete bullet"
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        ),
                      })}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      );
    }

    if (sectionKey === "projects") {
      const visibleProj = (resume.projects || []).filter((p) => !p.hidden);
      if (visibleProj.length === 0) return null;
      return renderSectionChrome(
        "projects",
        idx,
        <div className="re-a4-entries">
          {visibleProj.map((proj, pIdx) => (
            <article key={proj.id} className="re-a4-entry" style={{ marginBottom: vars.itemGap }}>
              <div className="re-a4-entry__head">
                <div className="re-a4-entry__title-inline">
                  {renderEditableBlock({
                    targetId: `proj:${proj.id}:name`,
                    text: proj.name,
                    asTag: "strong",
                    inlineWrapper: true,
                  })}
                </div>
                <div className="re-a4-entry__meta-tools">
                  {proj.url
                    ? renderEditableBlock({
                        targetId: `proj:${proj.id}:url`,
                        text: proj.url,
                        asTag: "span",
                        className: "re-a4-entry__meta",
                        inlineWrapper: true,
                      })
                    : null}
                  <div className="re-entry-mini-actions">
                    <button
                      type="button"
                      disabled={pIdx === 0}
                      onClick={() =>
                        onCommitChange?.(moveEntryInSection(resume, "projects", proj.id, -1), null, "Move project up")
                      }
                      title="Move project up"
                    >
                      <ArrowUp size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onCommitChange?.(toggleEntryHiddenInSection(resume, "projects", proj.id, true), null, "Hide project")
                      }
                      title="Hide project"
                    >
                      <EyeOff size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onCommitChange?.(deleteEntryFromSection(resume, "projects", proj.id), null, "Delete project")
                      }
                      title="Delete project"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              </div>
              {proj.technologies?.length > 0 ? (
                <div className="re-a4-tech">
                  <strong>Technologies:</strong>{" "}
                  {renderEditableBlock({
                    targetId: `proj:${proj.id}:technologies`,
                    text: proj.technologies.join(", "),
                    asTag: "span",
                    inlineWrapper: true,
                  })}
                </div>
              ) : null}
              <ul className="re-a4-bullets">
                {(proj.bullets || []).map((bullet, bIdx) => (
                  <li key={`${proj.id}-b-${bIdx}`} style={{ marginBottom: vars.bulletGap }}>
                    {renderEditableBlock({
                      targetId: `proj:${proj.id}:bullet:${bIdx}`,
                      text: bullet,
                      multiline: true,
                      asTag: "span",
                      extraActions: (
                        <>
                          <button
                            type="button"
                            disabled={bIdx === 0}
                            onClick={() =>
                              onCommitChange?.(
                                moveBulletInEntry(resume, "projects", proj.id, bIdx, -1),
                                null,
                                "Move bullet up"
                              )
                            }
                            title="Move bullet up"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            disabled={(proj.bullets || []).length <= 1}
                            onClick={() =>
                              onCommitChange?.(
                                deleteBulletFromEntry(resume, "projects", proj.id, bIdx),
                                null,
                                "Delete bullet"
                              )
                            }
                            title="Delete bullet"
                          >
                            <Trash2 size={12} />
                          </button>
                        </>
                      ),
                    })}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      );
    }

    if (sectionKey === "education") {
      const visibleEdu = (resume.education || []).filter((e) => !e.hidden);
      if (visibleEdu.length === 0) return null;
      return renderSectionChrome(
        "education",
        idx,
        <div className="re-a4-entries">
          {visibleEdu.map((edu) => {
            const meta = [edu.graduationYear, edu.cgpa ? `CGPA: ${edu.cgpa}` : ""]
              .filter(Boolean)
              .join(" | ");
            return (
              <article key={edu.id} className="re-a4-entry" style={{ marginBottom: vars.itemGap }}>
                <div className="re-a4-entry__head">
                  <div className="re-a4-entry__title-inline">
                    {renderEditableBlock({
                      targetId: `edu:${edu.id}:degree`,
                      text: edu.degree,
                      asTag: "strong",
                      inlineWrapper: true,
                    })}
                    <span> &mdash; </span>
                    {renderEditableBlock({
                      targetId: `edu:${edu.id}:institution`,
                      text: edu.institution,
                      asTag: "span",
                      inlineWrapper: true,
                    })}
                  </div>
                  <div className="re-a4-entry__meta-tools">
                    {meta
                      ? renderEditableBlock({
                          targetId: `edu:${edu.id}:meta`,
                          text: meta,
                          asTag: "span",
                          className: "re-a4-entry__meta",
                          inlineWrapper: true,
                        })
                      : null}
                    <div className="re-entry-mini-actions">
                      <button
                        type="button"
                        onClick={() =>
                          onCommitChange?.(toggleEntryHiddenInSection(resume, "education", edu.id, true), null, "Hide education")
                        }
                        title="Hide entry"
                      >
                        <EyeOff size={11} />
                      </button>
                    </div>
                  </div>
                </div>
                {edu.coursework?.length > 0 ? (
                  <div className="re-a4-tech">
                    <strong>Relevant Coursework:</strong>{" "}
                    {renderEditableBlock({
                      targetId: `edu:${edu.id}:coursework`,
                      text: edu.coursework.join(", "),
                      asTag: "span",
                      inlineWrapper: true,
                    })}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      );
    }

    if (sectionKey === "certifications") {
      const certs = resume.certifications || [];
      if (certs.length === 0) return null;
      return renderSectionChrome(
        "certifications",
        idx,
        <ul className="re-a4-bullets">
          {certs.map((cert, cIdx) => (
            <li key={`cert-${cIdx}`} style={{ marginBottom: vars.bulletGap }}>
              {renderEditableBlock({
                targetId: `cert:${cIdx}`,
                text: cert,
                asTag: "span",
              })}
            </li>
          ))}
        </ul>
      );
    }

    return null;
  };

  if (!resume) return null;

  const candidate = resume.candidate || {};
  const contactLineText = formatCandidateContactLine(candidate);

  return (
    <div
      className="re-canvas-stage"
      onClick={() => {
        if (!hasActiveTextSelection()) {
          setActiveTargetId(null);
        }
      }}
    >
      <div
        ref={paperRef}
        className="re-a4-paper"
        style={{
          fontFamily: vars.fontFamilyCss,
          fontSize: vars.bodyPt,
          lineHeight: vars.lineHeight,
          padding: vars.paddingCss,
        }}
        onKeyUp={handleCaptureSelection}
      >
        {selectionPopover ? (
          <div
            className="re-selection-popover"
            style={{ top: `${selectionPopover.top}px`, left: `${selectionPopover.left}px` }}
            role="toolbar"
            aria-label="Selection AI actions"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() =>
                triggerAskAiFromTarget(selectionPopover.targetId, selectionPopover.selectedText)
              }
            >
              <Sparkles size={13} />
              Ask AI
            </button>
            <button
              type="button"
              disabled={aiBusy}
              onClick={() =>
                triggerAskAiFromTarget(
                  selectionPopover.targetId,
                  selectionPopover.selectedText,
                  "Improve the selected text to sound sharper, more technical, and recruiter-ready based strictly on existing facts."
                )
              }
            >
              {aiBusy ? <Loader2 size={13} className="spinner-icon" /> : <Wand2 size={13} />}
              Improve with AI
            </button>
          </div>
        ) : null}

        <header className="re-a4-header" style={{ textAlign: vars.headerAlign }}>
          {renderEditableBlock({
            targetId: "candidate.fullName",
            text: candidate.fullName,
            className: "re-a4-name",
            asTag: "h1",
            customStyle: { fontSize: vars.namePt },
          })}
          {renderEditableBlock({
            targetId: "candidate.headline",
            text: candidate.headline,
            className: "re-a4-headline",
            asTag: "div",
            customStyle: { fontSize: vars.headlinePt },
          })}
          {contactLineText
            ? renderEditableBlock({
                targetId: "candidate.contact",
                text: contactLineText,
                className: "re-a4-contact",
                asTag: "div",
                customStyle: { fontSize: vars.contactPt },
              })
            : null}
        </header>

        {orderedSections.map((key, idx) => renderSectionByKey(key, idx))}
      </div>
    </div>
  );
}
