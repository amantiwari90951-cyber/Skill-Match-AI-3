import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_AI_MODEL_ID } from "../../interview/config/aiModels";
import {
  fetchResumeEditorState,
  generateResumePdf,
  previewTailoredResume,
  requestAiResumeEdit,
  restoreResumeVersion,
  saveResumeEditorState,
  tailorResumeWithJob,
} from "../../interview/services/interview.api";
import {
  DEFAULT_RESUME_STYLE,
  applyTargetReplacement,
  resolveTargetDetails,
} from "../utils/resumeTargets";

const MAX_HISTORY_ENTRIES = 40;
const AUTOSAVE_DEBOUNCE_MS = 1200;

async function parseErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text());
      if (parsed?.message) return parsed.message;
    } catch {
      // Ignore non-JSON blob
    }
  }
  if (data?.message) return data.message;
  if (err?.code === "ECONNABORTED" || /timeout/i.test(err?.message || "")) {
    return "The AI model request timed out. Please retry or select another model.";
  }
  return fallback;
}

/**
 * Coordinates the interactive resume workspace state: undo/redo history, debounced MongoDB autosave,
 * version restoration, localized AI alternative suggestions, job URL tailoring, and A4 PDF export.
 */
export function useResumeEditor(interviewId, initialModelId = null) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reportMeta, setReportMeta] = useState(null);

  const [resume, setResume] = useState(null);
  const [style, setStyle] = useState(DEFAULT_RESUME_STYLE);
  const [selectedModel, setSelectedModel] = useState(initialModelId || DEFAULT_AI_MODEL_ID);

  const [revision, setRevision] = useState(1);
  const [versionsMeta, setVersionsMeta] = useState([]);
  const [atsValidation, setAtsValidation] = useState(null);
  const [keywordAnalysisReport, setKeywordAnalysisReport] = useState(null);
  const [tailoredJobContext, setTailoredJobContext] = useState(null);

  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [saveState, setSaveState] = useState("saved"); // "saved" | "dirty" | "saving" | "error"
  const [saveError, setSaveError] = useState("");
  const [lastSavedAt, setLastSavedAt] = useState(null);

  // Selection + Chat + Suggestion Review state
  const [selectedContext, setSelectedContext] = useState(null); // { targetId, sectionLabel, originalText, selectedText, surroundingContext }
  const [chatMessages, setChatMessages] = useState([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");

  // Active un-committed suggestion previewer (AI rewrite alternatives OR job tailoring item)
  // Shape: { mode: "ai_edit" | "job_tailor", items: [{ id, targetId, sectionLabel, originalText, proposedText, label, rationale }], activeIndex: number, warnings: string[] }
  const [pendingReview, setPendingReview] = useState(null);

  // Job tailoring workflow state
  const [tailorBusy, setTailorBusy] = useState(false);
  const [tailorError, setTailorError] = useState("");
  const [requiresManualPaste, setRequiresManualPaste] = useState(false);
  const [tailorPlan, setTailorPlan] = useState(null); // { jobInfo, assistantSummary, suggestions, warnings }

  // PDF preview + download state
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [pdfPreviewData, setPdfPreviewData] = useState(null);
  const [pdfPreviewLoading, setPdfPreviewLoading] = useState(false);
  const [pdfPreviewError, setPdfPreviewError] = useState("");
  const [pdfDownloading, setPdfDownloading] = useState(false);

  const latestRef = useRef({
    resume: null,
    style: DEFAULT_RESUME_STYLE,
    revision: 1,
    dirty: false,
    saving: false,
  });

  useEffect(() => {
    latestRef.current.resume = resume;
    latestRef.current.style = style;
    latestRef.current.revision = revision;
  }, [resume, style, revision]);

  const applyLoadedWorkspaceData = useCallback((data) => {
    setReportMeta(data.reportMeta || null);
    setResume(data.tailoredResume);
    setStyle(data.tailoredResumeStyle || DEFAULT_RESUME_STYLE);
    setRevision(data.revision || 1);
    setVersionsMeta(data.versionsMeta || []);
    setAtsValidation(data.atsValidation || null);
    setKeywordAnalysisReport(data.keywordAnalysisReport || null);
    setTailoredJobContext(data.tailoredJobContext || null);
    if (data.reportMeta?.aiModelId) {
      setSelectedModel(data.reportMeta.aiModelId);
    }
    setUndoStack([]);
    setRedoStack([]);
    setSaveState("saved");
    setSaveError("");
    latestRef.current.dirty = false;
  }, []);

  const loadWorkspace = useCallback(
    async (overrideModelId = null) => {
      if (!interviewId) return;
      const modelToUse = typeof overrideModelId === "string" && overrideModelId.trim()
        ? overrideModelId.trim()
        : selectedModel;
      if (typeof overrideModelId === "string" && overrideModelId.trim()) {
        setSelectedModel(overrideModelId.trim());
      }
      setLoading(true);
      setLoadError("");
      try {
        const data = await fetchResumeEditorState({
          interviewReportId: interviewId,
          modelId: modelToUse || undefined,
        });
        applyLoadedWorkspaceData(data);
      } catch (err) {
        setLoadError(await parseErrorMessage(err, "Could not load resume editor workspace."));
      } finally {
        setLoading(false);
      }
    },
    [interviewId, selectedModel, applyLoadedWorkspaceData]
  );

  useEffect(() => {
    if (!interviewId) return undefined;
    let active = true;
    const controller = new AbortController();
    fetchResumeEditorState({
      interviewReportId: interviewId,
      modelId: initialModelId || undefined,
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) return;
        applyLoadedWorkspaceData(data);
        setLoadError("");
      })
      .catch(async (err) => {
        if (
          !active ||
          err?.code === "ERR_CANCELED" ||
          err?.name === "CanceledError" ||
          err?.name === "AbortError"
        ) {
          return;
        }
        setLoadError(await parseErrorMessage(err, "Could not load resume editor workspace."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [interviewId, initialModelId, applyLoadedWorkspaceData]);

  const persistToBackend = useCallback(
    async ({ createSnapshot = false, snapshotLabel = "Edited resume", source = "manual" } = {}) => {
      const current = latestRef.current;
      if (!interviewId || !current.resume || current.saving) {
        return { ok: false };
      }

      current.saving = true;
      setSaveState("saving");
      setSaveError("");

      const sentResume = current.resume;
      const sentStyle = current.style;

      try {
        const saved = await saveResumeEditorState({
          interviewReportId: interviewId,
          tailoredResume: sentResume,
          tailoredResumeStyle: sentStyle,
          expectedRevision: current.revision,
          createSnapshot,
          snapshotLabel,
          source,
        });

        setRevision(saved.revision);
        latestRef.current.revision = saved.revision;
        if (saved.versionsMeta) {
          setVersionsMeta(saved.versionsMeta);
        }
        setLastSavedAt(saved.savedAt || new Date().toISOString());

        // Only mark fully saved if user didn't edit again while save was in flight
        const stillSameSnapshot =
          latestRef.current.resume === sentResume && latestRef.current.style === sentStyle;
        if (stillSameSnapshot) {
          latestRef.current.dirty = false;
          setSaveState("saved");
        } else {
          latestRef.current.dirty = true;
          setSaveState("dirty");
        }
        return { ok: true, saved };
      } catch (err) {
        const msg = await parseErrorMessage(err, "Failed to save resume edits.");
        setSaveState("error");
        setSaveError(msg);
        return { ok: false, message: msg };
      } finally {
        latestRef.current.saving = false;
      }
    },
    [interviewId]
  );

  // Debounced autosave when dirty
  useEffect(() => {
    if (saveState !== "dirty" || loading || !resume) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      persistToBackend({ createSnapshot: false });
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [saveState, loading, resume, style, persistToBackend]);

  /**
   * Commits a document/style transition atomically onto the Undo stack and flags dirty for autosave.
   */
  const commitChange = useCallback(
    (nextResume, nextStyle = null, historyLabel = "Edit") => {
      setResume((prevResume) => {
        const resolvedStyle = nextStyle ?? latestRef.current.style;
        const resolvedResume =
          typeof nextResume === "function" ? nextResume(prevResume) : nextResume;

        if (!prevResume || (resolvedResume === prevResume && resolvedStyle === latestRef.current.style)) {
          return prevResume;
        }

        setUndoStack((prevUndo) => [
          ...prevUndo.slice(-(MAX_HISTORY_ENTRIES - 1)),
          {
            resume: prevResume,
            style: latestRef.current.style,
            label: historyLabel,
          },
        ]);
        setRedoStack([]);
        latestRef.current.dirty = true;
        setSaveState("dirty");
        return resolvedResume;
      });

      if (nextStyle) {
        setStyle(nextStyle);
      }
    },
    []
  );

  const commitStyleChange = useCallback(
    (partialStyle, historyLabel = "Appearance update") => {
      setStyle((prevStyle) => {
        const nextStyle = { ...prevStyle, ...partialStyle };
        setUndoStack((prevUndo) => [
          ...prevUndo.slice(-(MAX_HISTORY_ENTRIES - 1)),
          {
            resume: latestRef.current.resume,
            style: prevStyle,
            label: historyLabel,
          },
        ]);
        setRedoStack([]);
        latestRef.current.dirty = true;
        setSaveState("dirty");
        return nextStyle;
      });
    },
    []
  );

  const undo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const previous = prevUndo[prevUndo.length - 1];

      setRedoStack((prevRedo) => [
        ...prevRedo.slice(-(MAX_HISTORY_ENTRIES - 1)),
        {
          resume: latestRef.current.resume,
          style: latestRef.current.style,
          label: previous.label,
        },
      ]);

      setResume(previous.resume);
      setStyle(previous.style);
      latestRef.current.dirty = true;
      setSaveState("dirty");

      // Re-sync selected context text if it still exists
      setSelectedContext((prevCtx) => {
        if (!prevCtx) return null;
        const refreshed = resolveTargetDetails(previous.resume, prevCtx.targetId);
        return refreshed
          ? {
              ...prevCtx,
              originalText: refreshed.text,
              selectedText: refreshed.text,
              surroundingContext: refreshed.surroundingContext,
            }
          : null;
      });

      return prevUndo.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1];

      setUndoStack((prevUndo) => [
        ...prevUndo.slice(-(MAX_HISTORY_ENTRIES - 1)),
        {
          resume: latestRef.current.resume,
          style: latestRef.current.style,
          label: next.label,
        },
      ]);

      setResume(next.resume);
      setStyle(next.style);
      latestRef.current.dirty = true;
      setSaveState("dirty");
      return prevRedo.slice(0, -1);
    });
  }, []);

  // Keyboard shortcuts: Ctrl+Z (Undo) / Ctrl+Shift+Z or Ctrl+Y (Redo) outside active inputs
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const isEditingField =
        tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable;
      if (isEditingField) return;

      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;

      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undo, redo]);

  const restoreVersion = useCallback(
    async (versionId) => {
      if (!interviewId || !versionId) return { ok: false };
      setSaveState("saving");
      try {
        const res = await restoreResumeVersion({
          interviewReportId: interviewId,
          versionId,
          expectedRevision: latestRef.current.revision,
        });
        setUndoStack((prevUndo) => [
          ...prevUndo.slice(-(MAX_HISTORY_ENTRIES - 1)),
          {
            resume: latestRef.current.resume,
            style: latestRef.current.style,
            label: "Before version restore",
          },
        ]);
        setRedoStack([]);
        setResume(res.tailoredResume);
        setStyle(res.tailoredResumeStyle || DEFAULT_RESUME_STYLE);
        setRevision(res.revision);
        setVersionsMeta(res.versionsMeta || []);
        setPendingReview(null);
        latestRef.current.dirty = false;
        setSaveState("saved");
        return { ok: true };
      } catch (err) {
        const msg = await parseErrorMessage(err, "Unable to restore saved version.");
        setSaveState("error");
        setSaveError(msg);
        return { ok: false, message: msg };
      }
    },
    [interviewId]
  );

  const selectTargetForContext = useCallback((targetId, customSelectedText = null) => {
    const details = resolveTargetDetails(latestRef.current.resume, targetId);
    if (!details) return false;

    setSelectedContext({
      targetId: details.targetId,
      sectionLabel: details.sectionLabel,
      originalText: details.text,
      selectedText: customSelectedText?.trim() || details.text,
      surroundingContext: details.surroundingContext,
    });
    return true;
  }, []);

  const clearSelectedContext = useCallback(() => {
    setSelectedContext(null);
  }, []);

  const askAiForEdit = useCallback(
    async (instruction, explicitTarget = null) => {
      const ctx = explicitTarget || selectedContext;
      if (!ctx || !instruction?.trim()) {
        setAiError("Select a sentence or resume entry first, then describe the change you want.");
        return { ok: false };
      }

      const freshTarget = resolveTargetDetails(latestRef.current.resume, ctx.targetId);
      if (!freshTarget) {
        setAiError("That resume entry was changed or removed. Please re-select text on the resume.");
        setSelectedContext(null);
        return { ok: false };
      }

      setAiBusy(true);
      setAiError("");

      const userTurn = {
        id: `msg_u_${Date.now()}`,
        role: "user",
        sectionLabel: freshTarget.sectionLabel,
        selectedText: ctx.selectedText,
        instruction: instruction.trim(),
      };
      setChatMessages((prev) => [...prev, userTurn]);

      try {
        const result = await requestAiResumeEdit({
          interviewReportId: interviewId,
          targetId: freshTarget.targetId,
          sectionLabel: freshTarget.sectionLabel,
          originalText: freshTarget.text,
          selectedText: ctx.selectedText,
          instruction: instruction.trim(),
          surroundingContext: freshTarget.surroundingContext,
          modelId: selectedModel,
        });

        const seenProposals = new Set();
        const reviewItems = [];
        for (const alt of result.alternatives || []) {
          const proposalKey = String(alt.proposedText || "").trim().replace(/\s+/g, " ").toLowerCase();
          if (!proposalKey || seenProposals.has(proposalKey)) continue;
          seenProposals.add(proposalKey);
          reviewItems.push({
            id: alt.id,
            targetId: result.targetId,
            sectionLabel: freshTarget.sectionLabel,
            originalText: result.originalText,
            proposedText: alt.proposedText,
            label: alt.label,
            rationale: alt.rationale,
          });
        }

        setPendingReview({
          mode: "ai_edit",
          items: reviewItems,
          activeIndex: 0,
          warnings: result.warnings || [],
          modelName: result.model?.displayName || selectedModel,
        });

        const assistantTurn = {
          id: `msg_a_${Date.now()}`,
          role: "assistant",
          assistantMessage: result.assistantMessage,
          sectionLabel: freshTarget.sectionLabel,
          warnings: result.warnings || [],
          alternativesCount: reviewItems.length,
          modelName: result.model?.displayName || selectedModel,
        };
        setChatMessages((prev) => [...prev, assistantTurn]);

        return { ok: true, result };
      } catch (err) {
        const msg = await parseErrorMessage(
          err,
          "Selected AI model could not generate edit suggestions right now."
        );
        setAiError(msg);
        return { ok: false, message: msg };
      } finally {
        setAiBusy(false);
      }
    },
    [interviewId, selectedContext, selectedModel]
  );

  const navigateSuggestion = useCallback((delta) => {
    setPendingReview((prev) => {
      if (!prev || !prev.items?.length) return prev;
      const count = prev.items.length;
      const nextIndex = (prev.activeIndex + delta + count) % count;
      return { ...prev, activeIndex: nextIndex };
    });
  }, []);

  const selectSuggestionIndex = useCallback((index) => {
    setPendingReview((prev) => {
      if (!prev || !prev.items?.length) return prev;
      const clamped = Math.max(0, Math.min(index, prev.items.length - 1));
      return { ...prev, activeIndex: clamped };
    });
  }, []);

  const applyActiveSuggestion = useCallback(async () => {
    if (!pendingReview || !pendingReview.items?.length) return { ok: false };
    const activeItem = pendingReview.items[pendingReview.activeIndex];
    if (!activeItem) return { ok: false };

    const freshCheck = resolveTargetDetails(latestRef.current.resume, activeItem.targetId);
    if (!freshCheck) {
      setPendingReview(null);
      setAiError("Target entry no longer exists in the document.");
      return { ok: false };
    }

    const updatedResume = applyTargetReplacement(
      latestRef.current.resume,
      activeItem.targetId,
      activeItem.proposedText
    );

    commitChange(updatedResume, null, `AI edit: ${activeItem.sectionLabel}`);

    // If this suggestion came from Job Tailoring list, remove it from tailorPlan suggestions cleanly
    if (pendingReview.mode === "job_tailor") {
      setTailorPlan((prev) =>
        prev
          ? {
              ...prev,
              suggestions: (prev.suggestions || []).filter((s) => s.id !== activeItem.id),
            }
          : prev
      );
      const remaining = pendingReview.items.filter((_, idx) => idx !== pendingReview.activeIndex);
      if (remaining.length > 0) {
        setPendingReview({
          ...pendingReview,
          items: remaining,
          activeIndex: Math.min(pendingReview.activeIndex, remaining.length - 1),
        });
      } else {
        setPendingReview(null);
      }
    } else {
      setPendingReview(null);
    }

    // Save snapshot checkpoint asynchronously
    await persistToBackend({
      createSnapshot: true,
      snapshotLabel: `AI edit (${activeItem.sectionLabel})`,
      source: pendingReview.mode === "job_tailor" ? "job_tailor" : "ai_edit",
    });

    return { ok: true };
  }, [pendingReview, commitChange, persistToBackend]);

  const rejectActiveSuggestion = useCallback(() => {
    if (!pendingReview) return;
    const activeItem = pendingReview.items?.[pendingReview.activeIndex];

    if (pendingReview.mode === "job_tailor" && activeItem) {
      setTailorPlan((prev) =>
        prev
          ? {
              ...prev,
              suggestions: (prev.suggestions || []).filter((s) => s.id !== activeItem.id),
            }
          : prev
      );
      const remaining = pendingReview.items.filter((_, idx) => idx !== pendingReview.activeIndex);
      if (remaining.length > 0) {
        setPendingReview({
          ...pendingReview,
          items: remaining,
          activeIndex: Math.min(pendingReview.activeIndex, remaining.length - 1),
        });
        return;
      }
    }

    setPendingReview(null);
  }, [pendingReview]);

  const analyzeJobForTailoring = useCallback(
    async ({ jobUrl, jobDescriptionText }) => {
      setTailorBusy(true);
      setTailorError("");
      setRequiresManualPaste(false);
      try {
        const res = await tailorResumeWithJob({
          interviewReportId: interviewId,
          jobUrl,
          jobDescriptionText,
          modelId: selectedModel,
          currentResume: latestRef.current.resume,
        });

        setKeywordAnalysisReport(res.keywordAnalysisReport || null);
        setTailoredJobContext({
          ...(res.jobInfo || {}),
          keywordAnalysisReport: res.keywordAnalysisReport,
        });
        setTailorPlan({
          jobInfo: res.jobInfo,
          assistantSummary: res.tailoringPlan?.assistantSummary || "",
          suggestions: res.tailoringPlan?.suggestions || [],
          warnings: res.tailoringPlan?.warnings || [],
          modelName: res.model?.displayName || selectedModel,
        });

        const tailorSuggestions = res.tailoringPlan?.suggestions || [];
        if (tailorSuggestions.length > 0) {
          setPendingReview({
            mode: "job_tailor",
            items: tailorSuggestions.map((s) => ({
              id: s.id,
              targetId: s.targetId,
              sectionLabel: s.sectionLabel,
              originalText: s.originalText,
              proposedText: s.proposedText,
              label: "Job Tailoring",
              rationale: s.rationale,
            })),
            activeIndex: 0,
            warnings: res.tailoringPlan?.warnings || [],
            modelName: res.model?.displayName || selectedModel,
          });
        }

        return { ok: true, data: res };
      } catch (err) {
        const data = err?.response?.data;
        const msg = await parseErrorMessage(
          err,
          "Could not analyze that job posting right now. Try pasting the job description manually."
        );
        setTailorError(msg);
        if (data?.requiresManualPaste || err?.response?.status === 422) {
          setRequiresManualPaste(true);
        }
        return { ok: false, message: msg };
      } finally {
        setTailorBusy(false);
      }
    },
    [interviewId, selectedModel]
  );

  const previewTailorSuggestionOnDoc = useCallback(
    (suggestion) => {
      if (!tailorPlan?.suggestions?.length) return;
      const idx = tailorPlan.suggestions.findIndex((s) => s.id === suggestion.id);
      if (idx === -1) return;
      setPendingReview({
        mode: "job_tailor",
        items: tailorPlan.suggestions.map((s) => ({
          id: s.id,
          targetId: s.targetId,
          sectionLabel: s.sectionLabel,
          originalText: s.originalText,
          proposedText: s.proposedText,
          label: "Job Tailoring",
          rationale: s.rationale,
        })),
        activeIndex: idx,
        warnings: tailorPlan.warnings || [],
        modelName: tailorPlan.modelName || selectedModel,
      });
    },
    [tailorPlan, selectedModel]
  );

  const openPdfPreviewModal = useCallback(
    async (overrideModelId = null) => {
      const modelToUse = overrideModelId || selectedModel;
      setPdfPreviewOpen(true);
      setPdfPreviewLoading(true);
      setPdfPreviewError("");
      try {
        // Ensure latest unsaved edits are rendered and persisted seamlessly
        if (latestRef.current.dirty) {
          await persistToBackend({ createSnapshot: false });
        }
        const data = await previewTailoredResume({
          interviewReportId: interviewId,
          modelId: modelToUse,
          forceRegenerate: false,
          tailoredResume: latestRef.current.resume,
          tailoredResumeStyle: latestRef.current.style,
        });
        setPdfPreviewData(data);
        setAtsValidation(data.atsValidation || null);
        return { ok: true, data };
      } catch (err) {
        const msg = await parseErrorMessage(
          err,
          "Unable to validate and preview the A4 PDF right now."
        );
        setPdfPreviewError(msg);
        return { ok: false, message: msg };
      } finally {
        setPdfPreviewLoading(false);
      }
    },
    [interviewId, selectedModel, persistToBackend]
  );

  const downloadCurrentPdf = useCallback(async () => {
    setPdfDownloading(true);
    try {
      if (latestRef.current.dirty) {
        await persistToBackend({ createSnapshot: false });
      }
      const response = await generateResumePdf({
        interviewReportId: interviewId,
        modelId: selectedModel,
        tailoredResume: latestRef.current.resume,
        tailoredResumeStyle: latestRef.current.style,
      });

      const blob =
        response?.data instanceof Blob
          ? response.data
          : new Blob([response?.data ?? response], { type: "application/pdf" });
      if (blob.type === "application/json") {
        const text = await blob.text();
        let parsedMsg = "";
        try {
          parsedMsg = JSON.parse(text)?.message || "";
        } catch {
          // Keep default message
        }
        throw new Error(parsedMsg || "Unable to generate the tailored resume PDF.");
      }
      if (blob.size < 100) {
        throw new Error("Received an empty PDF file from the server. Please try again.");
      }
      const fileUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = `resume_${interviewId}.pdf`;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(fileUrl), 1500);
      return { ok: true };
    } catch (err) {
      const msg = await parseErrorMessage(
        err,
        "PDF download failed ATS or page validation. Review your layout and retry."
      );
      return { ok: false, message: msg };
    } finally {
      setPdfDownloading(false);
    }
  }, [interviewId, selectedModel, persistToBackend]);

  return {
    loading,
    loadError,
    reload: loadWorkspace,
    reportMeta,
    resume,
    style,
    selectedModel,
    setSelectedModel,
    revision,
    versionsMeta,
    atsValidation,
    keywordAnalysisReport,
    tailoredJobContext,

    // History & Saving
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undo,
    redo,
    commitChange,
    commitStyleChange,
    saveState,
    saveError,
    lastSavedAt,
    saveNow: persistToBackend,
    restoreVersion,

    // Contextual selection + AI editing
    selectedContext,
    selectTargetForContext,
    clearSelectedContext,
    chatMessages,
    aiBusy,
    aiError,
    setAiError,
    askAiForEdit,

    // Pending suggestion navigator
    pendingReview,
    navigateSuggestion,
    selectSuggestionIndex,
    applyActiveSuggestion,
    rejectActiveSuggestion,

    // Job tailoring
    tailorBusy,
    tailorError,
    requiresManualPaste,
    tailorPlan,
    analyzeJobForTailoring,
    previewTailorSuggestionOnDoc,

    // PDF preview & download
    pdfPreviewOpen,
    setPdfPreviewOpen,
    pdfPreviewData,
    pdfPreviewLoading,
    pdfPreviewError,
    pdfDownloading,
    openPdfPreviewModal,
    downloadCurrentPdf,
  };
}
