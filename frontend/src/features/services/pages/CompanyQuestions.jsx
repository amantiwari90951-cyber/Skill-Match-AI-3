import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertCircle,
  BookmarkCheck,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import Badge from "../../../components/Badge";
import Button from "../../../components/Button";
import EmptyState from "../../../components/EmptyState";
import Skeleton from "../../../components/Skeleton";
import { ToastContext } from "../../../components/toastContext";
import { useAuthContext } from "../../auth/auth.context";
import CompanySelectorGrid from "../components/CompanySelectorGrid";
import QuestionBankFilters from "../components/QuestionBankFilters";
import QuestionCard from "../components/QuestionCard";
import QuestionDetailModal from "../components/QuestionDetailModal";
import AdminCurationModal from "../components/AdminCurationModal";
import {
  fetchCompanies,
  fetchCompanyQuestionDetail,
  fetchCompanyQuestions,
  setQuestionBookmark,
  updateQuestionProgress,
} from "../services/companyQuestions.api";
import "../services.scss";

const INITIAL_FILTERS = {
  search: "",
  role: "",
  hiringTrack: "",
  experienceLevel: "",
  round: "",
  topic: "",
  difficulty: "",
  provenance: "",
  status: "",
  bookmarked: false,
  sort: "newest",
  page: 1,
};

/**
 * Source-backed Company-Specific Interview Questions and Answers workspace
 * covering Global Tech (Amazon, Google, Meta, Apple, Netflix) and India Campus (TCS, Wipro, Infosys).
 */
export default function CompanyQuestions() {
  const { user } = useAuthContext();
  const toastContext = useContext(ToastContext);
  const showToast = useCallback(
    (payload) => toastContext?.showToast?.(payload),
    [toastContext]
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const initialCompaniesParam = searchParams.get("companies") || searchParams.get("company") || "";

  const [selectedSlugs, setSelectedSlugs] = useState(() =>
    initialCompaniesParam
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  const [multiSelect, setMultiSelect] = useState(() => selectedSlugs.length > 1);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [companiesData, setCompaniesData] = useState({
    globalTech: [],
    indiaCampus: [],
    all: [],
    totalApprovedQuestions: 0,
  });
  const [companiesLoading, setCompaniesLoading] = useState(true);

  const [questionsData, setQuestionsData] = useState({
    questions: [],
    pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
    selectedCompanies: [],
    facets: {},
    requiresAuthForBookmarks: false,
  });
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [activeQuestion, setActiveQuestion] = useState(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const isAuthenticated = Boolean(user);
  const isAdmin = user?.role === "admin";

  // Keep URL query synchronized cleanly with selected companies
  useEffect(() => {
    const currentParam = searchParams.get("companies") || searchParams.get("company") || "";
    const nextParam = selectedSlugs.join(",");
    if (currentParam !== nextParam) {
      const next = new URLSearchParams(searchParams);
      if (nextParam) {
        next.delete("company");
        next.set("companies", nextParam);
      } else {
        next.delete("company");
        next.delete("companies");
      }
      setSearchParams(next, { replace: true });
    }
  }, [selectedSlugs, searchParams, setSearchParams]);

  // Load company directory & real counts
  useEffect(() => {
    let cancelled = false;
    fetchCompanies()
      .then((res) => {
        if (cancelled) return;
        setCompaniesData({
          globalTech: res.globalTech || [],
          indiaCampus: res.indiaCampus || [],
          all: res.companies || [],
          totalApprovedQuestions: res.totalApprovedQuestions || 0,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCompaniesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, refreshTick]);

  // Load filtered question bank
  useEffect(() => {
    let cancelled = false;
    const params = {
      ...(selectedSlugs.length > 0 ? { companies: selectedSlugs.join(",") } : {}),
      ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      ...(filters.role ? { role: filters.role } : {}),
      ...(filters.hiringTrack ? { hiringTrack: filters.hiringTrack } : {}),
      ...(filters.experienceLevel ? { experienceLevel: filters.experienceLevel } : {}),
      ...(filters.round ? { round: filters.round } : {}),
      ...(filters.topic ? { topic: filters.topic } : {}),
      ...(filters.difficulty ? { difficulty: filters.difficulty } : {}),
      ...(filters.provenance ? { provenance: filters.provenance } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.bookmarked ? { bookmarked: "true" } : {}),
      sort: filters.sort,
      page: filters.page,
      limit: 12,
    };

    const timerId = window.setTimeout(() => {
      setLoadError("");
      setQuestionsLoading(true);
      fetchCompanyQuestions(params)
        .then((res) => {
          if (cancelled) return;
          setQuestionsData({
            questions: res.questions || [],
            pagination: res.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 },
            selectedCompanies: res.selectedCompanies || [],
            facets: res.facets || {},
            requiresAuthForBookmarks: Boolean(res.requiresAuthForBookmarks),
          });
        })
        .catch((err) => {
          if (cancelled) return;
          setLoadError(err?.response?.data?.message || "Failed to load company questions.");
        })
        .finally(() => {
          if (!cancelled) setQuestionsLoading(false);
        });
    }, filters.search ? 220 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [selectedSlugs, filters, user, refreshTick]);

  const handleSelectCompany = (slug) => {
    setFilters((prev) => ({
      ...prev,
      role: "",
      hiringTrack: "",
      page: 1,
    }));

    setSelectedSlugs((prev) => {
      if (multiSelect) {
        return prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      }
      return prev.length === 1 && prev[0] === slug ? [] : [slug];
    });
  };

  const handleToggleMultiSelect = (enabled) => {
    setMultiSelect(enabled);
    if (!enabled && selectedSlugs.length > 1) {
      setSelectedSlugs([selectedSlugs[0]]);
    }
  };

  const handleSelectGroup = (category) => {
    const slugs = (companiesData.all || [])
      .filter((c) => c.category === category)
      .map((c) => c.slug);
    setMultiSelect(true);
    setSelectedSlugs(slugs);
    setFilters((prev) => ({ ...prev, role: "", hiringTrack: "", page: 1 }));
  };

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      page: field === "page" ? value : 1,
    }));
  };

  const handleToggleBookmark = async (question) => {
    if (!isAuthenticated) {
      showToast({
        title: "Sign in to bookmark",
        message: "Bookmarks and preparation status sync with your Skill Match AI account.",
        tone: "info",
      });
      return;
    }

    const nextBookmarked = !question.userProgress?.isBookmarked;
    try {
      const res = await setQuestionBookmark(question.questionId, nextBookmarked);
      const updatedProg = res.userProgress;

      setQuestionsData((prev) => ({
        ...prev,
        questions: prev.questions.map((item) =>
          item.questionId === question.questionId ? { ...item, userProgress: updatedProg } : item
        ),
      }));
      setActiveQuestion((prev) =>
        prev && prev.questionId === question.questionId
          ? { ...prev, userProgress: updatedProg }
          : prev
      );
      setRefreshTick((t) => t + 1);
    } catch {
      showToast({
        title: "Bookmark update failed",
        message: "Could not save bookmark state right now.",
        tone: "error",
      });
    }
  };

  const handleChangeProgress = async (question, status) => {
    if (!isAuthenticated) {
      showToast({
        title: "Sign in to track progress",
        message: "Sign in to track which questions you have practiced or mastered.",
        tone: "info",
      });
      return;
    }

    try {
      const res = await updateQuestionProgress(question.questionId, {
        preparationStatus: status,
      });
      const updatedProg = res.userProgress;
      setQuestionsData((prev) => ({
        ...prev,
        questions: prev.questions.map((item) =>
          item.questionId === question.questionId ? { ...item, userProgress: updatedProg } : item
        ),
      }));
      setActiveQuestion((prev) =>
        prev && prev.questionId === question.questionId
          ? { ...prev, userProgress: updatedProg }
          : prev
      );
      setRefreshTick((t) => t + 1);
      showToast({
        title: "Progress saved",
        message: `Marked as "${status}".`,
        tone: "success",
      });
    } catch {
      showToast({
        title: "Progress error",
        message: "Could not update study status right now.",
        tone: "error",
      });
    }
  };

  const handleOpenDetail = async (question) => {
    setActiveQuestion(question);
    try {
      const res = await fetchCompanyQuestionDetail(question.questionId);
      if (res?.question) {
        setActiveQuestion(res.question);
      }
    } catch {
      // Keep card-hydrated question details if refresh request fails
    }
  };

  const overallStats = useMemo(() => {
    const all = companiesData.all || [];
    const total = companiesData.totalApprovedQuestions || 0;
    const bookmarked = all.reduce((acc, c) => acc + (c.stats?.bookmarkedCount || 0), 0);
    const practiced = all.reduce((acc, c) => acc + (c.stats?.practicedCount || 0), 0);
    return { total, bookmarked, practiced };
  }, [companiesData]);

  const singleSelectedProfile =
    questionsData.selectedCompanies?.length === 1 ? questionsData.selectedCompanies[0] : null;

  return (
    <div className="services-page cq-page">
      <Navbar />

      <main className="cq-main">
        {/* Hero Header */}
        <section className="cq-hero">
          <div className="cq-hero__content">
            <Badge tone="accent">
              <Building2 size={14} />
              Company Interview Question Bank
            </Badge>
            <h1>
              Targeted Questions,{" "}
              <span className="cq-accent-text">Verified Sources.</span>
            </h1>
            <p className="cq-hero__lead">
              Select a company to explore interview questions organized by hiring track, round,
              difficulty, and topic — with step-by-step answers, code in C++/Java/Python/JS, SQL,
              STAR templates, and original source links.
            </p>
          </div>

          <div className="cq-hero__panel">
            <div className="cq-stat-pills">
              <div className="cq-stat-tile">
                <strong>{companiesData.totalApprovedQuestions}</strong>
                <span>Curated Questions</span>
              </div>
              <div className="cq-stat-tile">
                <strong>8</strong>
                <span>Supported Companies</span>
              </div>
              {isAuthenticated ? (
                <div className="cq-stat-tile">
                  <strong>{overallStats.practiced}</strong>
                  <span>Practiced / Mastered</span>
                </div>
              ) : (
                <div className="cq-stat-tile">
                  <strong>Free</strong>
                  <span>Open Access</span>
                </div>
              )}
            </div>

            <div className="cq-hero__actions">
              {isAuthenticated ? (
                <div className="cq-auth-status">
                  <CheckCircle2 size={15} />
                  <span>
                    Signed in as <strong>{user.username || user.email}</strong>
                  </span>
                  {overallStats.bookmarked > 0 ? (
                    <span className="cq-inline-bookmarks">
                      <BookmarkCheck size={14} /> {overallStats.bookmarked} bookmarked
                    </span>
                  ) : null}
                </div>
              ) : (
                <div className="cq-guest-banner">
                  <span>Sign in to bookmark questions & track your preparation progress.</span>
                  <Link to="/login">
                    <Button size="sm" variant="secondary">
                      Sign in
                    </Button>
                  </Link>
                </div>
              )}

              {isAdmin ? (
                <Button size="sm" onClick={() => setAdminModalOpen(true)}>
                  <ShieldCheck size={15} />
                  Manage Sources (Admin)
                </Button>
              ) : null}
            </div>
          </div>
        </section>

        {/* Provenance Transparency Strip */}
        <section className="cq-provenance-strip" aria-label="Source Classification Legend">
          <div className="cq-provenance-strip__item">
            <Badge tone="accent">Official resource</Badge>
            <span>Published directly on employer career/prep docs</span>
          </div>
          <div className="cq-provenance-strip__item">
            <Badge tone="success">Candidate reported</Badge>
            <span>From published candidate interview experiences</span>
          </div>
          <div className="cq-provenance-strip__item">
            <Badge tone="neutral">Editorial question collection</Badge>
            <span>Company-tagged curation without an individual interview date claim</span>
          </div>
          <div className="cq-provenance-strip__item">
            <Badge tone="warning">Representative practice</Badge>
            <span>Educational practice aligned to role skills</span>
          </div>
        </section>

        {/* Company Selector Grid */}
        {companiesLoading ? (
          <div className="cq-company-skeletons">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} height={116} radius="var(--radius-md)" />
            ))}
          </div>
        ) : (
          <CompanySelectorGrid
            globalTech={companiesData.globalTech}
            indiaCampus={companiesData.indiaCampus}
            selectedSlugs={selectedSlugs}
            multiSelect={multiSelect}
            onToggleMultiSelect={handleToggleMultiSelect}
            onSelectCompany={handleSelectCompany}
            onClearSelection={() => {
              setSelectedSlugs([]);
              setFilters((prev) => ({ ...prev, role: "", hiringTrack: "", page: 1 }));
            }}
            onSelectGroup={handleSelectGroup}
            isAuthenticated={isAuthenticated}
          />
        )}

        {/* Active Single Company Profile Callout */}
        {singleSelectedProfile ? (
          <section className="cq-company-banner" aria-label={`${singleSelectedProfile.name} overview`}>
            <div className="cq-company-banner__info">
              <div className="cq-company-banner__head">
                <h2>{singleSelectedProfile.name} Question Bank</h2>
                <Badge tone="neutral">
                  {singleSelectedProfile.category === "india_campus"
                    ? "India Campus Hiring"
                    : "Global Technology"}
                </Badge>
              </div>
              <p>{singleSelectedProfile.description}</p>
              {singleSelectedProfile.hiringTracks?.length > 0 ? (
                <div className="cq-company-banner__tracks">
                  <span>Tracks:</span>
                  {singleSelectedProfile.hiringTracks.map((tr) => (
                    <button
                      key={tr}
                      type="button"
                      className={`cq-track-chip ${filters.hiringTrack === tr ? "is-active" : ""}`}
                      onClick={() =>
                        handleFilterChange("hiringTrack", filters.hiringTrack === tr ? "" : tr)
                      }
                    >
                      {tr}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {singleSelectedProfile.officialPrepLinks?.length > 0 ? (
              <div className="cq-company-banner__links">
                <span>Official prep links</span>
                {singleSelectedProfile.officialPrepLinks.map((lnk) => (
                  <a
                    key={lnk.url}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cq-source-link"
                  >
                    {lnk.label}
                    <ExternalLink size={13} />
                  </a>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Filters + Search */}
        <QuestionBankFilters
          filters={filters}
          facets={questionsData.facets}
          totalMatches={questionsData.pagination.total}
          filtersOpen={filtersOpen}
          onToggleFiltersOpen={() => setFiltersOpen((o) => !o)}
          onFilterChange={handleFilterChange}
          onClearAll={() => setFilters(INITIAL_FILTERS)}
          isAuthenticated={isAuthenticated}
        />

        {/* Questions Grid */}
        <section className="cq-questions-section" aria-label="Interview Questions List">
          {questionsData.requiresAuthForBookmarks ? (
            <EmptyState
              icon={BookmarkCheck}
              title="Sign in to view your bookmarked questions"
              description="Guest browsing supports all questions, filters, and source links. Sign in to save personal bookmarks."
              action={
                <Link to="/login">
                  <Button size="sm">Sign in</Button>
                </Link>
              }
            />
          ) : loadError ? (
            <EmptyState
              icon={AlertCircle}
              title="Could not load interview questions"
              description={loadError}
              action={
                <Button size="sm" onClick={() => setRefreshTick((t) => t + 1)}>
                  Retry
                </Button>
              }
            />
          ) : questionsLoading ? (
            <div className="cq-questions-grid">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} height={240} radius="var(--radius-md)" />
              ))}
            </div>
          ) : questionsData.questions.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No matching questions found"
              description="Try clearing one or more filters or switching companies to view more source-backed questions."
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setFilters(INITIAL_FILTERS);
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="cq-questions-grid">
                {questionsData.questions.map((question) => (
                  <QuestionCard
                    key={question.questionId}
                    question={question}
                    isAuthenticated={isAuthenticated}
                    onOpenDetail={handleOpenDetail}
                    onToggleBookmark={handleToggleBookmark}
                    onChangeProgress={handleChangeProgress}
                  />
                ))}
              </div>

              {questionsData.pagination.totalPages > 1 ? (
                <nav className="cq-pagination" aria-label="Question pagination">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={questionsData.pagination.page <= 1}
                    onClick={() =>
                      handleFilterChange("page", Math.max(1, questionsData.pagination.page - 1))
                    }
                  >
                    <ChevronLeft size={15} />
                    Previous
                  </Button>
                  <span>
                    Page {questionsData.pagination.page} of {questionsData.pagination.totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={
                      questionsData.pagination.page >= questionsData.pagination.totalPages
                    }
                    onClick={() =>
                      handleFilterChange(
                        "page",
                        Math.min(
                          questionsData.pagination.totalPages,
                          questionsData.pagination.page + 1
                        )
                      )
                    }
                  >
                    Next
                    <ChevronRight size={15} />
                  </Button>
                </nav>
              ) : null}
            </>
          )}
        </section>
      </main>

      {activeQuestion ? (
        <QuestionDetailModal
          key={activeQuestion.questionId}
          question={activeQuestion}
          isAuthenticated={isAuthenticated}
          onClose={() => setActiveQuestion(null)}
          onToggleBookmark={handleToggleBookmark}
          onChangeProgress={handleChangeProgress}
          onToast={showToast}
        />
      ) : null}

      {adminModalOpen && isAdmin ? (
        <AdminCurationModal
          onClose={() => setAdminModalOpen(false)}
          onDataUpdated={() => setRefreshTick((t) => t + 1)}
          onToast={showToast}
        />
      ) : null}

      <Footer />
    </div>
  );
}
