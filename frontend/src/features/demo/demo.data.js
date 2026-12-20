/**
 * Static client-side fixture shaped like the Mongoose InterviewReport schema.
 * Used exclusively by Demo Mode (/demo and /demo/report) with zero network or Gemini calls.
 */
export const DEMO_CONTEXT = {
  company: "Northwind Labs",
  level: "Entry / Associate",
  candidateSummary:
    "B.Tech CSBS final-year student with full-stack internship experience building React dashboards, Express REST APIs, and MongoDB/SQL schemas.",
  jobSnippet:
    "Associate Software Engineer — Build customer-facing React/TypeScript web apps, Node.js REST services, SQL queries, and containerized CI/CD deployments.",
};

export const DEMO_REPORT = {
  _id: "demo-northwind-ase",
  title: "Associate Software Engineer",
  company: "Northwind Labs",
  level: "Entry / Associate",
  createdAt: "2026-11-15T10:30:00.000Z",
  matchScore: 78,
  matchedSkills: ["React", "Node.js", "SQL", "Git", "REST APIs"],
  keywordMatchScore: 74,
  keywordAnalysisReport: {
    alignmentScore: 74,
    weightsUsed: { critical: 70, preferred: 20, responsibilities: 10 },
    counts: {
      total: 8,
      demonstrated: 5,
      partiallyDemonstrated: 1,
      missing: 2,
      criticalTotal: 5,
      criticalDemonstrated: 4,
      importantTotal: 1,
      preferredTotal: 2,
      responsibilitiesTotal: 1,
    },
    demonstrated: [
      {
        requirement: "React",
        importance: "critical",
        category: "framework",
        status: "demonstrated",
        evidence: "Built customer-facing React dashboards with reusable hooks during full-stack internship.",
      },
      {
        requirement: "Node.js",
        importance: "critical",
        category: "technical_keyword",
        status: "demonstrated",
        evidence: "Implemented Express REST services and API validation on Node.js.",
      },
      {
        requirement: "SQL",
        importance: "critical",
        category: "technical_keyword",
        status: "demonstrated",
        evidence: "Designed relational SQL schemas and query indexing in academic projects.",
      },
      {
        requirement: "REST APIs",
        importance: "critical",
        category: "technical_keyword",
        status: "demonstrated",
        evidence: "Built authenticated REST endpoints with structured HTTP error handling.",
      },
      {
        requirement: "Git",
        importance: "important",
        category: "technical_keyword",
        status: "demonstrated",
        evidence: "Collaborated using Git feature branches and pull-request workflows.",
      },
    ],
    partiallyDemonstrated: [
      {
        requirement: "CI/CD",
        importance: "preferred",
        category: "preferred_qualification",
        status: "partially_demonstrated",
        evidence: "Used Git pull-request checks and manual cloud deployments on Vercel.",
        explanation: "Deployment exposure exists, though automated test/lint CI pipeline config is not yet documented.",
        gapSuggestion: "Add a GitHub Actions workflow running npm run lint and build on pull requests.",
      },
    ],
    missing: [
      {
        requirement: "TypeScript",
        importance: "critical",
        category: "critical_skill",
        status: "missing",
        evidence: "No supporting evidence found in supplied resume or profile.",
        gapSuggestion: "Migrate an existing React hook and Express route to strict TypeScript interfaces.",
      },
      {
        requirement: "Docker",
        importance: "preferred",
        category: "preferred_qualification",
        status: "missing",
        evidence: "No supporting evidence found in supplied resume or profile.",
        gapSuggestion: "Containerize your Node API + database stack using a multi-stage Dockerfile and docker-compose.",
      },
    ],
    criticalRequirements: [
      { requirement: "React", status: "demonstrated", importance: "critical" },
      { requirement: "Node.js", status: "demonstrated", importance: "critical" },
      { requirement: "SQL", status: "demonstrated", importance: "critical" },
      { requirement: "REST APIs", status: "demonstrated", importance: "critical" },
      { requirement: "TypeScript", status: "missing", importance: "critical" },
    ],
    preferredRequirements: [
      { requirement: "CI/CD", status: "partially_demonstrated", importance: "preferred" },
      { requirement: "Docker", status: "missing", importance: "preferred" },
    ],
    scoreDisclaimer:
      "Internal job-description alignment score computed deterministically from verified resume evidence (70% critical & core requirements, 20% preferred qualifications, 10% responsibilities & competencies). This is not a real employer ATS score or guarantee.",
  },
  skillGaps: [
    {
      skill: "TypeScript",
      severity: "high",
      reason:
        "Northwind Labs shares strict TypeScript interfaces between React clients and Node APIs to catch payload mismatches at compile time.",
      practiceTask:
        "Convert one Express endpoint and its React fetch hook to TypeScript using a shared response type.",
    },
    {
      skill: "Docker",
      severity: "medium",
      reason:
        "Local development and integration tests run inside reproducible Docker containers alongside PostgreSQL.",
      practiceTask:
        "Write a multi-stage Dockerfile for a Node API and wire it to a database service in docker-compose.yml.",
    },
    {
      skill: "CI/CD",
      severity: "low",
      reason:
        "Every pull request runs automated lint, unit test, and production build checks before peer review.",
      practiceTask:
        "Add a GitHub Actions workflow that runs npm ci, lint, and vite build on pull requests.",
    },
  ],
  technicalQuestions: [
    {
      question:
        "How do you prevent stale state or race conditions when fetching data in React on rapid filter or route changes?",
      intention:
        "Checks whether you understand effect cleanup, request cancellation, and asynchronous UI consistency.",
      answer:
        "Use an AbortController inside useEffect to cancel in-flight fetch/axios requests on cleanup, or track a request-latest flag so stale responses never overwrite newer state. Also consider debouncing search inputs and surfacing loading/error boundaries cleanly.",
    },
    {
      question:
        "Design a pagination and filtering strategy for a Node.js + SQL endpoint serving 500k+ records.",
      intention:
        "Evaluates database indexing awareness and the difference between offset and cursor-based pagination.",
      answer:
        "Avoid large OFFSET scans by using keyset (cursor) pagination indexed on (created_at, id). Validate filter inputs with a schema (such as Zod), add composite indexes matching common WHERE + ORDER BY clauses, and return nextCursor alongside bounded page sizes.",
    },
    {
      question:
        "How would you structure authentication cookies and protected API routes in an Express application?",
      intention:
        "Tests practical web security fundamentals around JWTs, cookies, CORS, and session revocation.",
      answer:
        "Issue short-lived signed tokens in HttpOnly, SameSite cookies over HTTPS, configure explicit CORS origins with credentials, verify the token in route middleware before handlers execute, and maintain a revocation/blacklist check or refresh rotation for logout.",
    },
    {
      question:
        "What problems does TypeScript solve in a full-stack JavaScript codebase, and how do you handle runtime validation?",
      intention:
        "Probes your readiness to close the TypeScript gap and distinguish compile-time types from runtime checks.",
      answer:
        "TypeScript catches contract mismatches during refactoring and IDE editing, while runtime validators like Zod parse untrusted HTTP payloads at the API boundary. Combining Zod with inferred types gives single-source-of-truth safety from request to UI.",
    },
    {
      question:
        "Explain how you would debug a slow React page where typing into an input lags noticeably.",
      intention:
        "Assesses profiling workflow, re-render isolation, and pragmatic optimization judgment.",
      answer:
        "Profile with React DevTools Profiler to identify which subtree re-renders per keystroke. Move local input state closer to the input, memoize expensive derived lists with useMemo, virtualize long tables if needed, and avoid recreating unstable context objects.",
    },
    {
      question:
        "How do REST API status codes, idempotency, and structured error payloads make frontend integration more reliable?",
      intention:
        "Checks API design clarity and end-to-end ownership between client and server.",
      answer:
        "Consistent 4xx/5xx status codes let clients separate validation errors (400/422) from auth failures (401/403) and transient server errors (5xx). Making PUT/DELETE idempotent protects against retries, and uniform JSON error shapes simplify toast/inline error handling.",
    },
  ],
  behavioralQuestions: [
    {
      question:
        "Tell me about a bug or integration issue that took longer than expected to track down. How did you isolate it?",
      intention:
        "Looks for systematic debugging habits, ownership, and calm communication under pressure.",
      answer:
        "Use STAR: describe the failing symptom, how you reproduced it minimally, the logs or network traces that narrowed the root cause, the fix plus regression check you added, and what you changed in your workflow afterward.",
    },
    {
      question:
        "Describe a time you had to pick up an unfamiliar tool or codebase quickly to ship a feature.",
      intention:
        "Signals how quickly you can ramp up on Northwind's TypeScript and Docker stack.",
      answer:
        "Highlight how you read existing tests/PRs first, built a small vertical slice early to get feedback, asked targeted questions after trying solutions, and documented setup gotchas for the next teammate.",
    },
    {
      question:
        "Tell me about a disagreement over a technical trade-off on a team project and how you resolved it.",
      intention:
        "Evaluates collaboration, ego-free reasoning, and focus on user/product outcomes.",
      answer:
        "Frame both options fairly against constraints like deadline, maintainability, and performance. Explain how you tested or prototyped to settle assumptions objectively and committed cleanly once the team decided.",
    },
  ],
  preparationPlan: [
    {
      day: 1,
      focus: "TypeScript Fundamentals & Strict Types",
      tasks: [
        "Review union types, generics, utility types (Pick/Omit/Partial), and strict null checks.",
        "Convert one existing Express route handler and request schema to TypeScript.",
      ],
    },
    {
      day: 2,
      focus: "Typed React Components & Hooks",
      tasks: [
        "Practice typing component props, event handlers, useRef, and custom data-fetching hooks.",
        "Add AbortController cleanup and inline error states to an async search view.",
      ],
    },
    {
      day: 3,
      focus: "SQL Indexing & API Reliability",
      tasks: [
        "Write 3 SQL queries comparing OFFSET vs cursor pagination with EXPLAIN output.",
        "Review REST status codes, Zod payload validation, and cookie auth security flags.",
      ],
    },
    {
      day: 4,
      focus: "Dockerizing Node & Database Services",
      tasks: [
        "Build a lightweight multi-stage Dockerfile for a Node/Express backend.",
        "Run the API and database together using docker-compose with healthchecks.",
      ],
    },
    {
      day: 5,
      focus: "CI/CD Pipelines & Automated Checks",
      tasks: [
        "Set up a GitHub Actions workflow running lint, unit tests, and production build.",
        "Practice explaining how CI checks prevent broken merges on a team.",
      ],
    },
    {
      day: 6,
      focus: "Mock Technical & System Deep-Dive",
      tasks: [
        "Answer all 6 technical questions aloud using concise 2-minute explanations.",
        "Walk through one flagship project architecture diagram end-to-end.",
      ],
    },
    {
      day: 7,
      focus: "Behavioral Stories & Final Review",
      tasks: [
        "Refine 3 STAR stories covering debugging, fast ramp-up, and team trade-offs.",
        "Do a light review of your tailored bullet points and prepare 3 questions for the interviewer.",
      ],
    },
  ],
};
