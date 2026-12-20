import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Loader2,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import Button from "../../../components/Button";
import Badge from "../../../components/Badge";

const QUICK_AI_PROMPTS = [
  { label: "More professional", instruction: "Make this wording more professional and recruiter-friendly without inventing any facts." },
  { label: "Shorten", instruction: "Shorten this description to be crisp and concise while keeping all technical details." },
  { label: "Action verbs", instruction: "Strengthen the opening action verb and clarify technical ownership." },
  { label: "Fix grammar", instruction: "Fix grammar, punctuation, and clarity with minimal change to meaning." },
  { label: "Highlight tech", instruction: "Highlight the relevant technical skills already present without adding new tools." },
];

/**
 * Left-panel AI writing assistant supporting highlighted-text context, quick edit prompts,
 * natural-language instructions, session chat history, and factual warnings.
 */
export default function ResumeAIChatPanel({
  selectedContext,
  onClearContext,
  chatMessages,
  aiBusy,
  aiError,
  onAskAi,
  pendingReview,
  onSelectOption,
  onApplySuggestion,
  onRejectSuggestion,
}) {
  const [instruction, setInstruction] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!instruction.trim() || !selectedContext || aiBusy) return;
    const textToSend = instruction.trim();
    setInstruction("");
    await onAskAi?.(textToSend);
  };

  return (
    <div className="re-panel-stack">
      <div className="re-panel-intro">
        <div className="re-panel-intro__head">
          <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
          <h3>AI Writing Assistant</h3>
        </div>
        <p>
          Highlight any phrase or click an entry on the resume canvas, then ask for targeted,
          zero-hallucination refinements.
        </p>
      </div>

      {selectedContext ? (
        <div className="re-context-card" aria-label="Selected resume context">
          <div className="re-context-card__head">
            <Badge tone="accent">{selectedContext.sectionLabel}</Badge>
            <button
              type="button"
              className="re-icon-close"
              onClick={onClearContext}
              aria-label="Remove selected text context"
              title="Clear selected context"
            >
              <X size={14} />
            </button>
          </div>
          <blockquote className="re-context-card__quote">
            {selectedContext.selectedText}
          </blockquote>
          {selectedContext.selectedText !== selectedContext.originalText ? (
            <span className="re-context-card__hint">
              Scoped inside entry: {selectedContext.originalText.slice(0, 95)}
              {selectedContext.originalText.length > 95 ? "..." : ""}
            </span>
          ) : null}
        </div>
      ) : (
        <div className="re-empty-context">
          <strong>No text selected yet</strong>
          <p>
            Select words in your resume document and click <em>Ask AI</em>, or click any bullet or
            summary entry on the right.
          </p>
        </div>
      )}

      {selectedContext ? (
        <div className="re-quick-chips" role="group" aria-label="Quick AI actions">
          {QUICK_AI_PROMPTS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              className="re-chip-btn"
              disabled={aiBusy}
              onClick={() => onAskAi?.(chip.instruction)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      ) : null}

      {aiError ? (
        <div className="auth-error" role="alert">
          <AlertCircle size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>{aiError}</span>
        </div>
      ) : null}

      <div className="re-chat-feed" aria-live="polite">
        {chatMessages.length === 0 ? (
          <div className="re-chat-placeholder">
            AI edits never overwrite your resume automatically. You can cycle alternatives and click{" "}
            <strong>Apply</strong> or <strong>Reject</strong>.
          </div>
        ) : (
          chatMessages.map((msg) =>
            msg.role === "user" ? (
              <div key={msg.id} className="re-chat-msg re-chat-msg--user">
                <div className="re-chat-msg__meta">
                  <User size={13} aria-hidden="true" />
                  <span>You · {msg.sectionLabel}</span>
                </div>
                <p>{msg.instruction}</p>
              </div>
            ) : (
              <div key={msg.id} className="re-chat-msg re-chat-msg--ai">
                <div className="re-chat-msg__meta">
                  <Bot size={13} aria-hidden="true" />
                  <span>{msg.modelName || "Assistant"}</span>
                </div>
                <p>{msg.assistantMessage}</p>
                {msg.warnings?.length > 0 ? (
                  <div className="re-chat-warning">
                    <AlertTriangle size={13} aria-hidden="true" />
                    <span>{msg.warnings.join(" ")}</span>
                  </div>
                ) : null}
              </div>
            )
          )
        )}

        {pendingReview?.mode === "ai_edit" && pendingReview.items?.length > 0 ? (
          <div className="re-chat-preview-actions">
            {pendingReview.items.length > 1 ? (
              <div className="re-chat-preview-actions__options">
                <span>
                  Previewing option {pendingReview.activeIndex + 1} of {pendingReview.items.length} on
                  document
                </span>
                <div className="re-chat-option-pills" role="tablist" aria-label="AI rewrite options">
                  {pendingReview.items.map((item, idx) => {
                    const isActive = idx === pendingReview.activeIndex;
                    return (
                      <button
                        key={item.id || idx}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`re-chat-option-pill ${isActive ? "is-active" : ""}`}
                        onClick={() => onSelectOption?.(idx)}
                      >
                        Option {idx + 1}
                        {item.label ? ` · ${item.label}` : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <div className="re-chat-preview-actions__buttons">
              <Button variant="primary" size="sm" onClick={onApplySuggestion}>
                Apply
              </Button>
              <Button variant="ghost" size="sm" onClick={onRejectSuggestion}>
                Reject
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <form className="re-chat-form" onSubmit={handleSubmit}>
        <label htmlFor="re-ai-prompt" className="sr-only">
          Instruction for AI resume edit
        </label>
        <textarea
          id="re-ai-prompt"
          rows={3}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          disabled={!selectedContext || aiBusy}
          placeholder={
            selectedContext
              ? "e.g. Make this sound more technical and emphasize React state architecture..."
              : "Select text or an entry on the resume first..."
          }
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
        />
        <div className="re-chat-form__foot">
          <span>{selectedContext ? "Ctrl+Enter to send" : "Click a resume entry to enable"}</span>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!selectedContext || !instruction.trim() || aiBusy}
          >
            {aiBusy ? (
              <>
                <Loader2 size={14} className="spinner-icon" aria-hidden="true" />
                Drafting...
              </>
            ) : (
              <>
                <Send size={14} aria-hidden="true" />
                Ask AI
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
