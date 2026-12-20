import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  History,
  Loader2,
  Redo2,
  Save,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import Logo from "../../../components/Logo";
import Button from "../../../components/Button";
import Badge from "../../../components/Badge";
import { AI_MODELS, DEFAULT_AI_MODEL_ID } from "../../interview/config/aiModels";
import ModelSelector from "../../interview/components/ModelSelector";

/**
 * Sticky editor header containing navigation, save/version status, undo/redo,
 * model selector, PDF actions, and the AI suggestion navigator banner.
 */
export default function ResumeEditorHeader({
  interviewId,
  reportMeta,
  saveState,
  saveError,
  lastSavedAt,
  versionsMeta,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSaveCheckpoint,
  onRestoreVersion,
  selectedModel,
  onModelChange,
  onPreviewPdf,
  onDownloadPdf,
  pdfBusy,
  pendingReview,
  onNavigateSuggestion,
  onApplySuggestion,
  onRejectSuggestion,
}) {
  const [historyOpen, setHistoryOpen] = useState(false);

  const activeSuggestion =
    pendingReview && pendingReview.items?.length > 0
      ? pendingReview.items[pendingReview.activeIndex]
      : null;

  const lockedModelConfig =
    AI_MODELS.find((m) => m.id === (selectedModel || DEFAULT_AI_MODEL_ID)) || AI_MODELS[0];

  return (
    <header className="re-header-wrap">
      <div className="re-topbar">
        <div className="re-topbar__left">
          <Logo to="/app" />
          <div className="re-topbar__divider" aria-hidden="true" />
          <Button to={`/interview/${interviewId}`} variant="ghost" size="sm">
            <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
            Report
          </Button>
          <div className="re-topbar__doc-meta">
            <strong>{reportMeta?.title || "Tailored Resume"}</strong>
            <span className={`re-save-pill re-save-pill--${saveState}`} role="status">
              {saveState === "saving" ? (
                <>
                  <Loader2 size={12} className="spinner-icon" aria-hidden="true" />
                  Saving...
                </>
              ) : saveState === "dirty" ? (
                <>
                  <Clock size={12} aria-hidden="true" />
                  Unsaved changes
                </>
              ) : saveState === "error" ? (
                <>
                  <AlertCircle size={12} aria-hidden="true" />
                  Save failed
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} aria-hidden="true" />
                  Saved
                  {lastSavedAt
                    ? ` · ${new Date(lastSavedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : ""}
                </>
              )}
            </span>
          </div>
        </div>

        <div className="re-topbar__actions">
          <div className="re-history-controls" role="group" aria-label="Edit history">
            <Button
              variant="ghost"
              size="sm"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <Undo2 size={15} strokeWidth={1.75} aria-hidden="true" />
              <span className="re-hide-xs">Undo</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!canRedo}
              onClick={onRedo}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
            >
              <Redo2 size={15} strokeWidth={1.75} aria-hidden="true" />
              <span className="re-hide-xs">Redo</span>
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSaveCheckpoint?.()}
            disabled={saveState === "saving"}
            title="Save named checkpoint"
          >
            {saveState === "error" ? (
              <Save size={15} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <BookmarkPlus size={15} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="re-hide-sm">{saveState === "error" ? "Retry Save" : "Save Version"}</span>
          </Button>

          <div className="re-version-menu-wrap">
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={historyOpen}
              aria-haspopup="menu"
              onClick={() => setHistoryOpen((prev) => !prev)}
            >
              <History size={15} strokeWidth={1.75} aria-hidden="true" />
              <span className="re-hide-sm">History ({versionsMeta?.length || 0})</span>
            </Button>

            {historyOpen ? (
              <div className="re-version-dropdown" role="menu" aria-label="Saved resume versions">
                <div className="re-version-dropdown__head">
                  <span>Saved Checkpoints</span>
                  <button
                    type="button"
                    className="re-icon-close"
                    onClick={() => setHistoryOpen(false)}
                    aria-label="Close history menu"
                  >
                    <X size={14} />
                  </button>
                </div>
                {(versionsMeta || []).length === 0 ? (
                  <p className="re-version-empty">No saved checkpoints yet.</p>
                ) : (
                  <ul className="re-version-list">
                    {versionsMeta.map((ver) => (
                      <li key={ver.versionId}>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setHistoryOpen(false);
                            onRestoreVersion?.(ver.versionId);
                          }}
                        >
                          <strong>{ver.label}</strong>
                          <span>
                            {new Date(ver.savedAt).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>

          <div
            className="re-locked-model"
            title={`Active AI model for Studio edits & PDF: ${lockedModelConfig.name}`}
          >
            <ModelSelector
              size="sm"
              value={selectedModel || DEFAULT_AI_MODEL_ID}
              onModelChange={onModelChange}
              disabled={pdfBusy}
            />
            <span className="re-hide-sm">{lockedModelConfig.name}</span>
          </div>

          <Button variant="secondary" size="sm" onClick={onPreviewPdf} disabled={pdfBusy}>
            <Eye size={15} strokeWidth={1.75} aria-hidden="true" />
            Preview PDF
          </Button>
          <Button variant="primary" size="sm" onClick={onDownloadPdf} disabled={pdfBusy}>
            {pdfBusy ? (
              <Loader2 size={15} className="spinner-icon" aria-hidden="true" />
            ) : (
              <Download size={15} strokeWidth={1.75} aria-hidden="true" />
            )}
            Download PDF
          </Button>
        </div>
      </div>

      {saveState === "error" && saveError ? (
        <div className="re-error-strip" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{saveError}</span>
          <Button variant="secondary" size="sm" onClick={() => onSaveCheckpoint?.()}>
            Retry Save
          </Button>
        </div>
      ) : null}

      {activeSuggestion ? (
        <div className="re-suggestion-bar" role="region" aria-label="AI suggestion navigator">
          <div className="re-suggestion-bar__info">
            <Badge tone="accent">
              <Sparkles size={12} aria-hidden="true" />
              {pendingReview.items.length > 1
                ? `Suggestion ${pendingReview.activeIndex + 1} of ${pendingReview.items.length}`
                : "AI Suggestion"}
            </Badge>
            <span className="re-suggestion-bar__target">
              {activeSuggestion.sectionLabel}
              {activeSuggestion.label ? ` · ${activeSuggestion.label}` : ""}
            </span>
            {activeSuggestion.rationale ? (
              <span className="re-suggestion-bar__rationale">{activeSuggestion.rationale}</span>
            ) : null}
          </div>

          <div className="re-suggestion-bar__actions">
            {pendingReview.items.length > 1 ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigateSuggestion?.(-1)}
                  aria-label="Previous suggestion"
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigateSuggestion?.(1)}
                  aria-label="Next suggestion"
                >
                  Next
                  <ChevronRight size={15} aria-hidden="true" />
                </Button>
              </>
            ) : null}
            <Button variant="primary" size="sm" onClick={onApplySuggestion}>
              <Check size={14} aria-hidden="true" />
              Apply
            </Button>
            <Button variant="secondary" size="sm" onClick={onRejectSuggestion}>
              <X size={14} aria-hidden="true" />
              Reject
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
