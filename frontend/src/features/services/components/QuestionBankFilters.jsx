import { Bookmark, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import Button from "../../../components/Button";

const PROVENANCE_OPTIONS = [
  { value: "", label: "All sources" },
  { value: "official_resource", label: "Official resource" },
  { value: "candidate_reported", label: "Candidate reported" },
  { value: "editorial_collection", label: "Editorial question collection" },
  { value: "representative_practice", label: "Representative practice" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Recently verified" },
  { value: "difficulty_asc", label: "Difficulty: Easy to Hard" },
  { value: "difficulty_desc", label: "Difficulty: Hard to Easy" },
  { value: "bookmarked_first", label: "Bookmarked first" },
  { value: "title_asc", label: "Title: A to Z" },
];

const STATUS_OPTIONS = [
  { value: "", label: "All progress" },
  { value: "Not Started", label: "Not Started" },
  { value: "Learning", label: "Learning" },
  { value: "Practiced", label: "Practiced" },
  { value: "Mastered", label: "Mastered" },
];

/**
 * Search and multi-facet filter bar driven directly by live backend company facets.
 */
export default function QuestionBankFilters({
  filters,
  facets = {},
  totalMatches = 0,
  filtersOpen = false,
  onToggleFiltersOpen,
  onFilterChange,
  onClearAll,
  isAuthenticated = false,
}) {
  const activeFilterCount = [
    filters.role,
    filters.hiringTrack,
    filters.experienceLevel,
    filters.round,
    filters.topic,
    filters.difficulty,
    filters.provenance,
    filters.status,
    filters.bookmarked ? "bookmarked" : "",
  ].filter(Boolean).length;

  return (
    <div className="cq-filters">
      <div className="cq-filters__bar">
        <div className="cq-search-box">
          <Search size={17} className="cq-search-box__icon" aria-hidden="true" />
          <input
            type="text"
            inputMode="search"
            value={filters.search}
            onChange={(e) => onFilterChange("search", e.target.value)}
            placeholder="Search questions, topics (e.g. React, SQL, OOP, BFS, STAR)..."
            aria-label="Search company interview questions"
          />
          {filters.search ? (
            <button
              type="button"
              className="cq-search-box__clear"
              onClick={() => onFilterChange("search", "")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>

        <div className="cq-filters__quick">
          <button
            type="button"
            className={`cq-filter-pill ${filters.bookmarked ? "is-active" : ""}`}
            onClick={() => onFilterChange("bookmarked", !filters.bookmarked)}
            title={isAuthenticated ? "Filter bookmarked questions" : "Sign in to bookmark questions"}
          >
            <Bookmark size={15} />
            Bookmarked
          </button>

          <button
            type="button"
            className={`cq-filter-pill ${filtersOpen || activeFilterCount > 0 ? "is-active" : ""}`}
            onClick={onToggleFiltersOpen}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal size={15} />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
          </button>

          <select
            className="cq-select cq-select--compact"
            value={filters.sort}
            onChange={(e) => onFilterChange("sort", e.target.value)}
            aria-label="Sort questions"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtersOpen ? (
        <div className="cq-filters__panel">
          <div className="cq-filter-grid">
            <label className="cq-field">
              <span>Role</span>
              <select value={filters.role} onChange={(e) => onFilterChange("role", e.target.value)}>
                <option value="">All roles</option>
                {(facets.roles || []).map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>

            <label className="cq-field">
              <span>Hiring Track</span>
              <select
                value={filters.hiringTrack}
                onChange={(e) => onFilterChange("hiringTrack", e.target.value)}
              >
                <option value="">All tracks</option>
                {(facets.hiringTracks || []).map((track) => (
                  <option key={track} value={track}>
                    {track}
                  </option>
                ))}
              </select>
            </label>

            <label className="cq-field">
              <span>Experience Level</span>
              <select
                value={filters.experienceLevel}
                onChange={(e) => onFilterChange("experienceLevel", e.target.value)}
              >
                <option value="">All levels</option>
                {(facets.experienceLevels || []).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>

            <label className="cq-field">
              <span>Interview Round</span>
              <select value={filters.round} onChange={(e) => onFilterChange("round", e.target.value)}>
                <option value="">All rounds</option>
                {(facets.rounds || []).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="cq-field">
              <span>Topic</span>
              <select value={filters.topic} onChange={(e) => onFilterChange("topic", e.target.value)}>
                <option value="">All topics</option>
                {(facets.topics || []).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="cq-field">
              <span>Difficulty</span>
              <select
                value={filters.difficulty}
                onChange={(e) => onFilterChange("difficulty", e.target.value)}
              >
                <option value="">All difficulties</option>
                {(facets.difficulties || ["Easy", "Medium", "Hard"]).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="cq-field">
              <span>Source Classification</span>
              <select
                value={filters.provenance}
                onChange={(e) => onFilterChange("provenance", e.target.value)}
              >
                {PROVENANCE_OPTIONS.map((opt) => (
                  <option key={opt.value || "all"} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            {isAuthenticated ? (
              <label className="cq-field">
                <span>My Progress</span>
                <select
                  value={filters.status}
                  onChange={(e) => onFilterChange("status", e.target.value)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value || "all"} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          <div className="cq-filters__panel-footer">
            <span className="cq-results-count">
              Showing {totalMatches} matching {totalMatches === 1 ? "question" : "questions"}
            </span>
            {activeFilterCount > 0 || filters.search ? (
              <Button variant="ghost" size="sm" onClick={onClearAll}>
                <RotateCcw size={14} />
                Reset filters
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="cq-filters__summary-line">
          <span>
            {totalMatches} verified {totalMatches === 1 ? "question" : "questions"}
          </span>
          {activeFilterCount > 0 || filters.search ? (
            <button type="button" className="cq-link-btn" onClick={onClearAll}>
              Clear filters
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
