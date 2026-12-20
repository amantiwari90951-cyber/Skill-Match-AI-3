import { useState } from "react";
import { useParams, useSearchParams } from "react-router";
import {
  FileWarning,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Target,
} from "lucide-react";
import "../../interview/style/interview.scss";
import "../style/resumeEditor.scss";
import { useResumeEditor } from "../hooks/useResumeEditor";
import {
  DEFAULT_RESUME_STYLE,
  toggleEntryHiddenInSection,
  toggleSectionHiddenInResume,
} from "../utils/resumeTargets";
import ResumeEditorHeader from "../components/ResumeEditorHeader";
import ResumeAIChatPanel from "../components/ResumeAIChatPanel";
import JobTailoringPanel from "../components/JobTailoringPanel";
import ResumeStylePanel from "../components/ResumeStylePanel";
import ResumeDocumentCanvas from "../components/ResumeDocumentCanvas";
import ResumePreviewModal from "../../interview/components/ResumePreviewModal";
import Skeleton from "../../../components/Skeleton";
import EmptyState from "../../../components/EmptyState";
import Button from "../../../components/Button";
import Navbar from "../../../components/Navbar";
import ModelSelector from "../../interview/components/ModelSelector";
import { AI_MODELS, DEFAULT_AI_MODEL_ID } from "../../interview/config/aiModels";
import { useToast } from "../../../hooks/useToast";

/**
 * Interactive two-panel AI Resume Editing Workspace inspired by modern document editors,
 * built natively into Skill Match AI's design system and ATS PDF pipeline.
 */
export default function ResumeEditorPage() {
  const { interviewId } = useParams();
  const [searchParams] = useSearchParams();
  const initialModelId = searchParams.get("model") || null;
  const { showToast } = useToast();
  const [sidebarTab, setSidebarTab] = useState("ai"); // "ai" | "job" | "style"
  const [mobilePane, setMobilePane] = useState("canvas"); // "tools" | "canvas"

  const editor = useResumeEditor(interviewId, initialModelId);
  const selectedModelMeta =
    AI_MODELS.find((m) => m.id === (editor.selectedModel || DEFAULT_AI_MODEL_ID)) || AI_MODELS[0];

  const handleSaveCheckpoint = async () => {
    const res = await editor.saveNow({
      createSnapshot: true,
      snapshotLabel: "Manual checkpoint",
      source: "manual",
    });
    if (res?.ok) {
      showToast({
        tone: "success",
        title: "Checkpoint saved",
        message: "Saved this revision to your resume version history.",
      });
    } else if (res?.message) {
      showToast({ tone: "error", title: "Save failed", message: res.message });
    }
  };

  const handleDownloadPdf = async () => {
    const res = await editor.downloadCurrentPdf();
    if (res?.ok) {
      showToast({
        tone: "success",
        title: "ATS PDF downloaded",
        message: "Your edited resume passed A4 validation checks and has been exported.",
      });
    } else {
      showToast({
        tone: "error",
        title: "PDF validation failed",
        message: res?.message || "Please review your layout or shorten content and retry.",
      });
    }
  };

  if (editor.loading) {
    return (
      <div className="re-shell">
        <Navbar />
        <main className="re-loading" aria-busy="true">
          <Skeleton width="260px" height={28} />
          <p>
            Preparing your live A4 resume workspace with {selectedModelMeta.name}...
          </p>
          <div className="re-loading__grid">
            <Skeleton width="100%" height={420} />
            <Skeleton width="100%" height={540} />
          </div>
        </main>
      </div>
    );
  }

  if (editor.loadError && !editor.resume) {
    return (
      <div className="re-shell">
        <Navbar />
        <main className="re-loading">
          <EmptyState
            icon={FileWarning}
            title="Could not open Resume Studio"
            description={editor.loadError}
            action={
              <div className="re-error-actions">
                <div className="re-error-model-picker">
                  <ModelSelector
                    size="sm"
                    value={editor.selectedModel}
                    onModelChange={editor.setSelectedModel}
                  />
                  <span>Try with {selectedModelMeta.name}</span>
                </div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <Button variant="primary" onClick={() => editor.reload(editor.selectedModel)}>
                    <RefreshCw size={15} /> Retry with {selectedModelMeta.shortLabel}
                  </Button>
                  <Button to={`/interview/${interviewId}`} variant="secondary">
                    Back to Report
                  </Button>
                </div>
              </div>
            }
          />
        </main>
      </div>
    );
  }

  return (
    <div className="re-shell">
      <ResumeEditorHeader
        interviewId={interviewId}
        reportMeta={editor.reportMeta}
        saveState={editor.saveState}
        saveError={editor.saveError}
        lastSavedAt={editor.lastSavedAt}
        versionsMeta={editor.versionsMeta}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        onUndo={editor.undo}
        onRedo={editor.redo}
        onSaveCheckpoint={handleSaveCheckpoint}
        onRestoreVersion={async (versionId) => {
          const res = await editor.restoreVersion(versionId);
          if (res?.ok) {
            showToast({
              tone: "success",
              title: "Version restored",
              message: "Restored selected resume checkpoint.",
            });
          }
        }}
        selectedModel={editor.selectedModel}
        onModelChange={editor.setSelectedModel}
        onPreviewPdf={() => editor.openPdfPreviewModal()}
        onDownloadPdf={handleDownloadPdf}
        pdfBusy={editor.pdfDownloading || editor.pdfPreviewLoading}
        pendingReview={editor.pendingReview}
        onNavigateSuggestion={editor.navigateSuggestion}
        onApplySuggestion={async () => {
          const res = await editor.applyActiveSuggestion();
          if (res?.ok) {
            showToast({
              tone: "success",
              title: "Suggestion applied",
              message: "Updated resume and saved undoable checkpoint.",
            });
          }
        }}
        onRejectSuggestion={editor.rejectActiveSuggestion}
      />

      <div className="re-mobile-switcher" role="tablist" aria-label="Editor views">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "tools"}
          className={mobilePane === "tools" ? "is-active" : ""}
          onClick={() => setMobilePane("tools")}
        >
          AI Assistant &amp; Tools
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "canvas"}
          className={mobilePane === "canvas" ? "is-active" : ""}
          onClick={() => setMobilePane("canvas")}
        >
          Live A4 Document
        </button>
      </div>

      <main id="main-content" className="re-workspace">
        <aside
          className={`re-sidebar ${mobilePane === "tools" ? "is-mobile-visible" : ""}`}
          aria-label="AI assistant and editing tools"
        >
          <div className="re-sidebar__tabs" role="tablist" aria-label="Workspace tool tabs">
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === "ai"}
              className={sidebarTab === "ai" ? "is-active" : ""}
              onClick={() => setSidebarTab("ai")}
            >
              <Sparkles size={14} aria-hidden="true" />
              AI Assistant
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === "job"}
              className={sidebarTab === "job" ? "is-active" : ""}
              onClick={() => setSidebarTab("job")}
            >
              <Target size={14} aria-hidden="true" />
              Job Tailor
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === "style"}
              className={sidebarTab === "style" ? "is-active" : ""}
              onClick={() => setSidebarTab("style")}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              Style
            </button>
          </div>

          <div className="re-sidebar__body">
            {sidebarTab === "ai" ? (
              <ResumeAIChatPanel
                selectedContext={editor.selectedContext}
                onClearContext={editor.clearSelectedContext}
                chatMessages={editor.chatMessages}
                aiBusy={editor.aiBusy}
                aiError={editor.aiError}
                onAskAi={editor.askAiForEdit}
                pendingReview={editor.pendingReview}
                onSelectOption={editor.selectSuggestionIndex}
                onApplySuggestion={editor.applyActiveSuggestion}
                onRejectSuggestion={editor.rejectActiveSuggestion}
              />
            ) : null}

            {sidebarTab === "job" ? (
              <JobTailoringPanel
                tailoredJobContext={editor.tailoredJobContext}
                keywordAnalysisReport={editor.keywordAnalysisReport}
                tailorPlan={editor.tailorPlan}
                tailorBusy={editor.tailorBusy}
                tailorError={editor.tailorError}
                requiresManualPaste={editor.requiresManualPaste}
                onAnalyzeJob={editor.analyzeJobForTailoring}
                onPreviewSuggestion={(item) => {
                  editor.previewTailorSuggestionOnDoc(item);
                  setMobilePane("canvas");
                }}
              />
            ) : null}

            {sidebarTab === "style" ? (
              <ResumeStylePanel
                style={editor.style}
                resume={editor.resume}
                onStyleChange={(partial) => editor.commitStyleChange(partial)}
                onResetStyle={() => editor.commitStyleChange(DEFAULT_RESUME_STYLE, "Reset appearance")}
                onRestoreSection={(sectionKey) =>
                  editor.commitChange(
                    toggleSectionHiddenInResume(editor.resume, sectionKey, false),
                    null,
                    `Restore ${sectionKey} section`
                  )
                }
                onRestoreEntry={(sectionKey, entryId) =>
                  editor.commitChange(
                    toggleEntryHiddenInSection(editor.resume, sectionKey, entryId, false),
                    null,
                    "Restore entry"
                  )
                }
              />
            ) : null}
          </div>
        </aside>

        <section
          className={`re-canvas-pane ${mobilePane === "canvas" ? "is-mobile-visible" : ""}`}
          aria-label="Live A4 resume document preview and direct editor"
        >
          <ResumeDocumentCanvas
            resume={editor.resume}
            style={editor.style}
            pendingReview={editor.pendingReview}
            aiBusy={editor.aiBusy}
            onCommitChange={editor.commitChange}
            onSelectForAi={editor.selectTargetForContext}
            onQuickAiInstruction={editor.askAiForEdit}
            onSwitchSidebarTab={(tab) => {
              setSidebarTab(tab);
              setMobilePane("tools");
            }}
            onApplySuggestion={editor.applyActiveSuggestion}
            onRejectSuggestion={editor.rejectActiveSuggestion}
          />
        </section>
      </main>

      <ResumePreviewModal
        open={editor.pdfPreviewOpen}
        onClose={() => editor.setPdfPreviewOpen(false)}
        previewData={editor.pdfPreviewData}
        previewLoading={editor.pdfPreviewLoading}
        previewError={editor.pdfPreviewError}
        pdfLoading={editor.pdfDownloading}
        onRetry={() => editor.openPdfPreviewModal()}
        onDownloadPdf={handleDownloadPdf}
      />
    </div>
  );
}
