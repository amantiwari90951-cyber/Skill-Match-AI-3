import { useState } from "react";
import { ChevronDown } from "lucide-react";
import Button from "../../../components/Button";

/**
 * Keyboard-accessible accordion list for technical and behavioral interview questions.
 */
export default function QuestionAccordion({ items = [], sectionId = "questions" }) {
  const [openMap, setOpenMap] = useState(() => ({ 0: true }));

  if (!items.length) {
    return <p className="empty-state">No questions generated for this section.</p>;
  }

  const allOpen = items.every((_, idx) => Boolean(openMap[idx]));

  const toggleIndex = (idx) => {
    setOpenMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleAll = () => {
    if (allOpen) {
      setOpenMap({});
      return;
    }
    const next = {};
    items.forEach((_, idx) => {
      next[idx] = true;
    });
    setOpenMap(next);
  };

  return (
    <div className="question-list">
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Button variant="ghost" size="sm" onClick={toggleAll}>
          {allOpen ? "Collapse all" : "Expand all"}
        </Button>
      </div>

      {items.map((item, index) => {
        const isOpen = Boolean(openMap[index]);
        const panelId = `${sectionId}-panel-${index}`;
        const buttonId = `${sectionId}-btn-${index}`;

        return (
          <article key={`${item.question}-${index}`} className="question-card">
            <button
              id={buttonId}
              type="button"
              className="question-card__header"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggleIndex(index)}
            >
              <span className="question-card__index">Q{index + 1}</span>
              <span className="question-card__question">{item.question}</span>
              <ChevronDown
                size={18}
                strokeWidth={1.75}
                aria-hidden="true"
                className={`question-card__chevron ${isOpen ? "question-card__chevron--open" : ""}`}
              />
            </button>

            {isOpen ? (
              <div id={panelId} role="region" aria-labelledby={buttonId} className="question-card__body">
                <div className="question-card__section">
                  <span className="question-card__tag question-card__tag--intention">Intention</span>
                  <p>{item.intention}</p>
                </div>
                <div className="question-card__section">
                  <span className="question-card__tag question-card__tag--answer">Answer</span>
                  <p>{item.answer}</p>
                </div>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
