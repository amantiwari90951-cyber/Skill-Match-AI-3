import { Link } from "react-router";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Gauge,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  UploadCloud,
} from "lucide-react";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import Button from "../../../components/Button";
import Badge from "../../../components/Badge";
import Card from "../../../components/Card";
import ScoreRing from "../../../components/ScoreRing";
import { useReveal } from "../../../hooks/useReveal";
import { useAuth } from "../../hooks/useAuth";
import "../landing.scss";

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: UploadCloud,
    title: "Upload your resume",
    description:
      "Drop a PDF or DOCX up to 5 MB, or type a quick summary of your projects, skills, and experience.",
  },
  {
    step: "02",
    icon: Target,
    title: "Match a job",
    description:
      "Paste the target job description. Skill Match AI scores role alignment and surfaces missing keywords and gaps.",
  },
  {
    step: "03",
    icon: CalendarDays,
    title: "Prepare for interview",
    description:
      "Review tailored technical and behavioral questions, check off a 7-day study plan, and export an ATS-friendly PDF resume.",
  },
];

const FEATURES = [
  {
    icon: Gauge,
    title: "Resume Match Analysis",
    description:
      "Benchmark your resume or background against real job requirements with a clear 0–100 match score and role fit summary.",
  },
  {
    icon: ClipboardCheck,
    title: "Interview Preparation",
    description:
      "Get role-specific technical and behavioral questions paired with interviewer intention notes and structured answer guides.",
  },
  {
    icon: Layers,
    title: "Skill-Gap Analysis",
    description:
      "Spot high, medium, and low-severity skill gaps early, complete with focused practice tasks to close them before interview day.",
  },
  {
    icon: FileCheck2,
    title: "ATS-Friendly Resume",
    description:
      "Generate a clean, tailored resume PDF aligned to the target job description directly from your saved report.",
  },
];

const REPORT_PILLARS = [
  {
    icon: Gauge,
    title: "Transparent scoring",
    description:
      "See how your core skills stack up alongside matched keywords and missing requirements—no black-box guesses.",
  },
  {
    icon: AlertTriangle,
    title: "Actionable skill gaps",
    description:
      "Every gap is ranked by severity (high, medium, or low) so you focus first on what moves the needle.",
  },
  {
    icon: CalendarDays,
    title: "7-day study plan",
    description:
      "Follow a day-by-day checklist of concrete tasks and track your completion right inside your report.",
  },
];

const SAMPLE_MATCHED = ["React", "Node.js", "SQL", "Git", "REST APIs"];
const SAMPLE_GAPS = ["TypeScript", "Docker", "CI/CD"];

/**
 * Public landing page introducing Skill Match AI, sample report preview, workflow, and privacy practices.
 */
export default function Landing() {
  const { user } = useAuth();
  const [howRef, howVisible] = useReveal();
  const [featuresRef, featuresVisible] = useReveal();
  const [reportRef, reportVisible] = useReveal();

  const primaryCtaPath = user ? "/app" : "/login";

  return (
    <div className="landing-page">
      <Navbar />

      <main id="main-content">
        <section className="landing-hero">
          <div className="landing-hero__grid-bg" aria-hidden="true" />
          <div className="landing-hero__glow" aria-hidden="true" />

          <div className="container landing-hero__inner">
            <div className="landing-hero__copy">
              <span className="landing-hero__eyebrow">
                <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
                AI-powered interview preparation
              </span>

              <h1>
                Understand Your Fit.
                <span className="gradient-text">Master Your Interview.</span>
              </h1>

              <p className="landing-hero__sub">
                Compare your resume against any job description in seconds. Get an honest match
                score, prioritized skill gaps, tailored technical &amp; behavioral Q&amp;A, and a
                day-by-day study roadmap.
              </p>

              <div className="landing-hero__ctas">
                <Button to={primaryCtaPath} variant="primary" size="lg">
                  Analyze My Resume
                  <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <Button to="/demo" variant="secondary" size="lg">
                  Explore Demo
                </Button>
              </div>

              <p className="landing-hero__helper">
                No account needed for Demo Mode. Live Mode requires a free account.
              </p>

              <ul className="landing-hero__highlights" aria-label="Key capabilities">
                <li>
                  <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Multi-model AI analysis</span>
                </li>
                <li>
                  <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                  <span>ATS Friendly Resume</span>
                </li>
                <li>
                  <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                  <span>8-company question bank</span>
                </li>
              </ul>
            </div>

            <Link
              id="sample-report"
              to="/demo/report"
              className="sample-card sample-card--link"
              aria-label="Open full demo report for Associate Software Engineer at Northwind Labs"
            >
              <div className="sample-card__top">
                <div className="sample-card__role">
                  <Badge tone="accent">Sample Report</Badge>
                  <h2>Associate Software Engineer</h2>
                  <p>Northwind Labs &middot; Entry / Associate</p>
                </div>
                <ScoreRing score={78} size={108} strokeWidth={8} label="MATCH" />
              </div>

              <div className="sample-card__boxes">
                <div className="sample-card__chip-box sample-card__chip-box--matched">
                  <span className="sample-card__box-title sample-card__box-title--matched">
                    <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
                    Matched skills
                  </span>
                  <div className="sample-card__chips">
                    {SAMPLE_MATCHED.map((skill) => (
                      <span key={skill} className="sample-card__chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="sample-card__chip-box sample-card__chip-box--gaps">
                  <span className="sample-card__box-title sample-card__box-title--gaps">
                    <AlertTriangle size={14} strokeWidth={1.75} aria-hidden="true" />
                    Gaps to close
                  </span>
                  <div className="sample-card__chips">
                    {SAMPLE_GAPS.map((skill) => (
                      <span key={skill} className="sample-card__chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="sample-card__pills">
                <span className="sample-card__pill">
                  <FileText size={14} strokeWidth={1.75} aria-hidden="true" />
                  6 technical questions
                </span>
                <span className="sample-card__pill">
                  <CalendarDays size={14} strokeWidth={1.75} aria-hidden="true" />
                  7-day plan
                </span>
                <span className="sample-card__pill">
                  <FileCheck2 size={14} strokeWidth={1.75} aria-hidden="true" />
                  Tailored resume
                </span>
              </div>

              <div className="sample-card__cta">
                <span>Open interactive sample report</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </div>
            </Link>
          </div>
        </section>

        <section
          id="how-it-works"
          ref={howRef}
          className={`landing-section landing-section--alt reveal ${howVisible ? "reveal--visible" : ""}`}
        >
          <div className="container">
            <div className="landing-section__head">
              <Badge tone="accent">How it works</Badge>
              <h2>From job posting to interview-ready in three steps</h2>
              <p>
                Built to cut through guesswork so you spend study hours on the skills and questions
                that actually appear in the loop.
              </p>
            </div>

            <div className="steps-grid">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.step} interactive className="step-card">
                    <span className="step-card__num" aria-hidden="true">
                      {item.step}
                    </span>
                    <span className="step-card__icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="features"
          ref={featuresRef}
          className={`landing-section reveal ${featuresVisible ? "reveal--visible" : ""}`}
        >
          <div className="container">
            <div className="landing-section__head">
              <Badge tone="accent">Core capabilities</Badge>
              <h2>Everything you need to land the interview</h2>
              <p>
                Every generated report combines resume analysis, targeted prep questions, gap
                prioritization, and an exportable resume PDF.
              </p>
            </div>

            <div className="features-grid">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title} interactive className="feature-card">
                    <span className="feature-card__icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section
          ref={reportRef}
          className={`landing-section landing-section--alt reveal ${reportVisible ? "reveal--visible" : ""}`}
        >
          <div className="container">
            <div className="landing-section__head">
              <Badge tone="accent">Structured output</Badge>
              <h2>A report you can act on</h2>
              <p>
                Explore a complete, interactive sample report in Demo Mode—no signup or API quota
                required.
              </p>
            </div>

            <div className="value-grid">
              {REPORT_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <Card key={pillar.title} interactive className="feature-card">
                    <span className="feature-card__icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <h3>{pillar.title}</h3>
                    <p>{pillar.description}</p>
                  </Card>
                );
              })}
            </div>

            <div className="landing-section__cta-row">
              <Button to="/demo/report" variant="primary" size="lg">
                See the full demo report
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>

        <section id="privacy" className="landing-section">
          <div className="container">
            <div className="privacy-band">
              <div className="privacy-band__copy">
                <Badge tone="accent">Privacy &amp; transparency</Badge>
                <h2>Clear about what is processed and saved</h2>
                <p>
                  We believe interview tools should be straightforward about your data. Demo Mode
                  runs 100% locally in your browser with sample fixtures, while Live Mode stores your
                  report text so you can revisit it anytime.
                </p>
                <Button to="/privacy" variant="secondary">
                  Read full Privacy Policy
                  <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </div>

              <ul className="privacy-band__list">
                <li>
                  <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    Uploaded PDF/DOCX resumes are parsed in memory—raw files are never saved to
                    disk.
                  </span>
                </li>
                <li>
                  <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    Extracted resume text, self-description, job description, and report output are
                    stored in MongoDB under your account.
                  </span>
                </li>
                <li>
                  <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    Prompt text is sent to your chosen AI model provider (Google Gemini or NVIDIA
                    NIM) to generate your match report and tailored resume PDF.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="final-cta-section">
          <div className="container">
            <div className="final-cta">
              <h2>Ready to benchmark your resume?</h2>
              <p>
                Create a free account to analyze your own resume and job description, or try Demo
                Mode right away.
              </p>
              <div className="final-cta__actions">
                <Button to={primaryCtaPath} variant="primary" size="lg">
                  Analyze My Resume
                </Button>
                <Button to="/register" variant="secondary" size="lg">
                  Create a free account
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
