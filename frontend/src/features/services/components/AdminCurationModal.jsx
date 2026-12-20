import { useEffect, useState } from "react";
import { Archive, CheckCircle2, ExternalLink, Link2, RefreshCw, Sparkles, X, XCircle } from "lucide-react";
import Badge from "../../../components/Badge";
import Button from "../../../components/Button";
import ModelSelector from "../../interview/components/ModelSelector";
import { DEFAULT_AI_MODEL_ID } from "../../interview/config/aiModels";
import {
  approveAdminQuestion,
  archiveAdminQuestion,
  createAdminSource,
  fetchAdminOverview,
  ingestAdminSource,
  refreshAdminSourceAvailability,
  rejectAdminQuestion,
  updateAdminQuestion,
} from "../services/companyQuestions.api";

const PROVENANCE_TYPES = [
  { value: "candidate_reported", label: "Candidate reported" },
  { value: "official_resource", label: "Official resource" },
  { value: "editorial_collection", label: "Editorial question collection" },
  { value: "representative_practice", label: "Representative practice" },
];

/**
 * Admin-only source submission, URL availability check, AI-assisted question extraction,
 * and moderation queue modal. Never mounted for non-admin users.
 */
export default function AdminCurationModal({ onClose, onDataUpdated, onToast }) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState([]);
  const [sources, setSources] = useState([]);
  const [questions, setQuestions] = useState([]);

  // New source & AI extraction form
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [publisher, setPublisher] = useState("");
  const [sourceType, setSourceType] = useState("candidate_reported");
  const [companySlug, setCompanySlug] = useState("tcs");
  const [interviewDate, setInterviewDate] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [modelId, setModelId] = useState(DEFAULT_AI_MODEL_ID);
  const [submitting, setSubmitting] = useState(false);

  // Inline edit state for moderation
  const [editingId, setEditingId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editShortAnswer, setEditShortAnswer] = useState("");

  const loadOverview = async (targetStatus = statusFilter) => {
    setLoading(true);
    try {
      const data = await fetchAdminOverview(targetStatus);
      setCompanies(data.companies || []);
      setSources(data.sources || []);
      setQuestions(data.questions || []);
    } catch (err) {
      onToast?.({
        title: "Curation load failed",
        message: err?.response?.data?.message || "Could not load admin curation data.",
        tone: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchAdminOverview(statusFilter)
      .then((data) => {
        if (!active) return;
        setCompanies(data.companies || []);
        setSources(data.sources || []);
        setQuestions(data.questions || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const handleSubmitSourceAndExtract = async (e, withAiIngest = false) => {
    e.preventDefault();
    if (!sourceUrl.trim()) return;

    setSubmitting(true);
    try {
      const created = await createAdminSource({
        sourceUrl: sourceUrl.trim(),
        sourceTitle: sourceTitle.trim() || undefined,
        publisher: publisher.trim() || undefined,
        sourceType,
        companySlugs: [companySlug],
        interviewDate: interviewDate.trim() || undefined,
        fetchNow: !pastedText.trim(),
      });

      let extractedMsg = "Source verified and registered.";
      if (withAiIngest && created.source?._id) {
        const ingested = await ingestAdminSource(created.source._id, {
          companySlug,
          pastedText: pastedText.trim() || created.extractedText || "",
          modelId,
        });
        extractedMsg = `Extracted ${ingested.createdCount || 0} candidate questions into Pending Review.`;
      }

      onToast?.({ title: "Source curation", message: extractedMsg, tone: "success" });
      setSourceUrl("");
      setSourceTitle("");
      setPublisher("");
      setInterviewDate("");
      setPastedText("");
      await loadOverview("pending_review");
      setStatusFilter("pending_review");
    } catch (err) {
      onToast?.({
        title: "Source error",
        message: err?.response?.data?.message || "Could not save or extract from this source.",
        tone: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleModeration = async (questionId, action) => {
    try {
      if (action === "approve") await approveAdminQuestion(questionId);
      if (action === "reject") await rejectAdminQuestion(questionId);
      if (action === "archive") await archiveAdminQuestion(questionId);
      await loadOverview();
      onDataUpdated?.();
      onToast?.({ title: "Updated", message: `Question marked as ${action}.`, tone: "success" });
    } catch (err) {
      onToast?.({
        title: "Moderation error",
        message: err?.response?.data?.message || "Action failed.",
        tone: "error",
      });
    }
  };

  const handleSaveEdit = async (questionId) => {
    try {
      await updateAdminQuestion(questionId, {
        questionTitle: editTitle,
        shortAnswer: editShortAnswer,
      });
      setEditingId("");
      await loadOverview();
      onDataUpdated?.();
      onToast?.({ title: "Saved", message: "Question edits saved.", tone: "success" });
    } catch (err) {
      onToast?.({
        title: "Update failed",
        message: err?.response?.data?.message || "Could not update question.",
        tone: "error",
      });
    }
  };

  const handleRefreshLink = async (sourceId) => {
    try {
      const res = await refreshAdminSourceAvailability(sourceId);
      await loadOverview();
      onToast?.({
        title: "Link check complete",
        message: `Availability: ${res.checkResult?.availabilityStatus || "checked"}`,
        tone: "info",
      });
    } catch {
      onToast?.({ title: "Link check failed", message: "Could not verify URL.", tone: "error" });
    }
  };

  return (
    <div
      className="cq-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cq-modal cq-modal--wide" role="dialog" aria-modal="true" aria-labelledby="cq-admin-title">
        <header className="cq-modal__header">
          <div className="cq-modal__header-main">
            <Badge tone="accent">Admin Source Curation</Badge>
            <h2 id="cq-admin-title">Verified Source Ingestion & Question Queue</h2>
          </div>
          <button type="button" className="cq-close-btn" onClick={onClose} aria-label="Close admin panel">
            <X size={18} />
          </button>
        </header>

        <div className="cq-modal__body">
          {/* Submit Source & Optional AI Extraction */}
          <form className="cq-admin-form" onSubmit={(e) => handleSubmitSourceAndExtract(e, true)}>
            <div className="cq-admin-form__head">
              <h3>Add Verified Interview Source</h3>
              <div className="cq-ai-box__model">
                <span>AI Extractor:</span>
                <ModelSelector value={modelId} onModelChange={setModelId} size="sm" disabled={submitting} />
              </div>
            </div>

            <div className="cq-filter-grid">
              <label className="cq-field">
                <span>Company</span>
                <select value={companySlug} onChange={(e) => setCompanySlug(e.target.value)}>
                  {companies.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cq-field">
                <span>Provenance Classification</span>
                <select value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
                  {PROVENANCE_TYPES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cq-field">
                <span>Public Source URL *</span>
                <input
                  type="url"
                  required
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://www.geeksforgeeks.org/..."
                />
              </label>

              <label className="cq-field">
                <span>Source Title (optional)</span>
                <input
                  type="text"
                  value={sourceTitle}
                  onChange={(e) => setSourceTitle(e.target.value)}
                  placeholder="Auto-detected if left blank"
                />
              </label>

              <label className="cq-field">
                <span>Publisher (optional)</span>
                <input
                  type="text"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="GeeksforGeeks / Official Docs"
                />
              </label>

              <label className="cq-field">
                <span>Explicit Interview Date (optional)</span>
                <input
                  type="text"
                  value={interviewDate}
                  onChange={(e) => setInterviewDate(e.target.value)}
                  placeholder="e.g. Oct 2025 (only if explicitly stated)"
                />
              </label>
            </div>

            <label className="cq-field cq-field--full">
              <span>Optional Manual Notes / Paraphrased Excerpt (recommended if site blocks bots)</span>
              <textarea
                rows={3}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste public interview excerpt or key questions for AI-assisted structuring into Pending Review..."
              />
            </label>

            <div className="cq-admin-form__actions">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={submitting || !sourceUrl.trim()}
                onClick={(e) => handleSubmitSourceAndExtract(e, false)}
              >
                <Link2 size={14} />
                Register Source Only
              </Button>
              <Button type="submit" size="sm" disabled={submitting || !sourceUrl.trim()}>
                <Sparkles size={14} />
                {submitting ? "Processing..." : "Save & Extract to Review Queue"}
              </Button>
            </div>
          </form>

          {/* Moderation Queue */}
          <section className="cq-section">
            <div className="cq-admin-queue-head">
              <h3>Question Bank Moderation ({questions.length})</h3>
              <div className="cq-lang-tabs">
                {["all", "pending_review", "approved", "rejected", "archived"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`cq-lang-tab ${statusFilter === st ? "is-active" : ""}`}
                    onClick={() => setStatusFilter(st)}
                  >
                    {st.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <p className="cq-muted-line">Loading curation queue...</p>
            ) : questions.length === 0 ? (
              <p className="cq-muted-line">No questions found in this moderation status.</p>
            ) : (
              <div className="cq-admin-list">
                {questions.map((q) => (
                  <div key={q.questionId} className="cq-admin-item">
                    <div className="cq-admin-item__top">
                      <div>
                        <strong>{q.questionTitle}</strong>
                        <div className="cq-admin-item__meta">
                          <span>{(q.companyNames || []).join(", ")}</span>
                          <span>· {q.provenanceLabel}</span>
                          <span>· Status: {q.verificationStatus}</span>
                          {q.hasPotentialDuplicate ? (
                            <Badge tone="warning">Possible duplicate title</Badge>
                          ) : null}
                        </div>
                      </div>

                      <div className="cq-admin-item__btns">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (editingId === q.questionId) {
                              setEditingId("");
                            } else {
                              setEditingId(q.questionId);
                              setEditTitle(q.questionTitle);
                              setEditShortAnswer(q.shortAnswer);
                            }
                          }}
                        >
                          {editingId === q.questionId ? "Cancel" : "Edit"}
                        </Button>
                        {q.verificationStatus !== "approved" ? (
                          <Button size="sm" onClick={() => handleModeration(q.questionId, "approve")}>
                            <CheckCircle2 size={14} />
                            Approve
                          </Button>
                        ) : null}
                        {q.verificationStatus !== "rejected" ? (
                          <Button size="sm" variant="secondary" onClick={() => handleModeration(q.questionId, "reject")}>
                            <XCircle size={14} />
                            Reject
                          </Button>
                        ) : null}
                        {q.verificationStatus !== "archived" ? (
                          <Button size="sm" variant="ghost" onClick={() => handleModeration(q.questionId, "archive")}>
                            <Archive size={14} />
                            Archive
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {editingId === q.questionId ? (
                      <div className="cq-admin-edit">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          aria-label="Edit question title"
                        />
                        <textarea
                          rows={2}
                          value={editShortAnswer}
                          onChange={(e) => setEditShortAnswer(e.target.value)}
                          aria-label="Edit short answer"
                        />
                        <Button size="sm" onClick={() => handleSaveEdit(q.questionId)}>
                          Save Changes
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Source Registry */}
          <section className="cq-section">
            <h3>Verified Sources Registry ({sources.length})</h3>
            <div className="cq-admin-list">
              {sources.map((src) => (
                <div key={src._id} className="cq-admin-item cq-admin-item--compact">
                  <div>
                    <strong>{src.sourceTitle}</strong>
                    <div className="cq-admin-item__meta">
                      <span>{src.publisher}</span>
                      <span>· Link: {src.availabilityStatus}</span>
                      <span>· Extraction: {src.extractionStatus}</span>
                    </div>
                  </div>
                  <div className="cq-admin-item__btns">
                    <Button size="sm" variant="ghost" onClick={() => handleRefreshLink(src._id)}>
                      <RefreshCw size={14} />
                      Verify Link
                    </Button>
                    <a
                      href={src.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cq-source-link"
                    >
                      Open
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
