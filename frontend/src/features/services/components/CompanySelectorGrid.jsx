import { Building2, Check, Globe2, GraduationCap, Layers } from "lucide-react";

/**
 * Clean dual-category company selector (Global Tech + India Campus) supporting single-select & compare modes.
 */
export default function CompanySelectorGrid({
  globalTech = [],
  indiaCampus = [],
  selectedSlugs = [],
  multiSelect = false,
  onToggleMultiSelect,
  onSelectCompany,
  onClearSelection,
  onSelectGroup,
  isAuthenticated = false,
}) {
  const renderCompanyCard = (company) => {
    const isSelected = selectedSlugs.includes(company.slug);
    const total = company.stats?.totalQuestions || 0;
    const practiced = company.stats?.practicedCount || 0;
    const progressPct = total > 0 ? Math.round((practiced / total) * 100) : 0;

    return (
      <button
        key={company.slug}
        type="button"
        className={`cq-company-card ${isSelected ? "is-selected" : ""}`}
        onClick={() => onSelectCompany(company.slug)}
        aria-pressed={isSelected}
      >
        <div className="cq-company-card__top">
          <span className="cq-company-card__code">{company.shortCode || company.name.slice(0, 3)}</span>
          <span className={`cq-company-card__check ${isSelected ? "is-active" : ""}`} aria-hidden="true">
            {isSelected ? <Check size={14} strokeWidth={2.4} /> : null}
          </span>
        </div>

        <div className="cq-company-card__body">
          <h3>{company.name}</h3>
          <p className="cq-company-card__tracks">
            {(company.hiringTracks || []).slice(0, 2).join(" · ") || "Software & Core CS"}
          </p>
        </div>

        <div className="cq-company-card__footer">
          <span className="cq-company-card__count">
            {total} {total === 1 ? "question" : "questions"}
          </span>
          {isAuthenticated && total > 0 ? (
            <span className="cq-company-card__progress-text">
              {practiced}/{total} done
            </span>
          ) : null}
        </div>

        {isAuthenticated && total > 0 ? (
          <div className="cq-company-card__bar" aria-hidden="true">
            <div className="cq-company-card__bar-fill" style={{ width: `${progressPct}%` }} />
          </div>
        ) : null}
      </button>
    );
  };

  return (
    <section className="cq-selector" aria-label="Company Selector">
      <div className="cq-selector__toolbar">
        <div className="cq-selector__toolbar-left">
          <button
            type="button"
            className={`cq-mode-pill ${selectedSlugs.length === 0 ? "is-active" : ""}`}
            onClick={onClearSelection}
          >
            <Layers size={14} />
            All 8 Companies
          </button>
          <button
            type="button"
            className="cq-mode-pill"
            onClick={() => onSelectGroup("india_campus")}
          >
            <GraduationCap size={14} />
            India Campus (TCS · Wipro · Infosys)
          </button>
          <button
            type="button"
            className="cq-mode-pill"
            onClick={() => onSelectGroup("global_tech")}
          >
            <Globe2 size={14} />
            FAANG / MAANG
          </button>
        </div>

        <label className="cq-multi-toggle">
          <input
            type="checkbox"
            checked={multiSelect}
            onChange={(e) => onToggleMultiSelect(e.target.checked)}
          />
          <span>Compare multiple companies</span>
        </label>
      </div>

      <div className="cq-selector__groups">
        <div className="cq-group">
          <div className="cq-group__header">
            <Globe2 size={16} />
            <h2>Global Technology Companies</h2>
            <span className="cq-group__sub">Amazon · Google · Meta · Apple · Netflix</span>
          </div>
          <div className="cq-company-grid">
            {globalTech.map(renderCompanyCard)}
          </div>
        </div>

        <div className="cq-group">
          <div className="cq-group__header">
            <Building2 size={16} />
            <h2>India Campus & Mass Hiring</h2>
            <span className="cq-group__sub">TCS · Wipro · Infosys</span>
          </div>
          <div className="cq-company-grid cq-company-grid--india">
            {indiaCampus.map(renderCompanyCard)}
          </div>
        </div>
      </div>
    </section>
  );
}
