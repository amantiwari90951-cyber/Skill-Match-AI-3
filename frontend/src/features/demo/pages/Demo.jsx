import { ArrowRight, CheckCircle2, FileText, ShieldCheck, Sparkles } from "lucide-react";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import Badge from "../../../components/Badge";
import Button from "../../../components/Button";
import Card from "../../../components/Card";
import ScoreRing from "../../../components/ScoreRing";
import { DEMO_CONTEXT, DEMO_REPORT } from "../demo.data";
import "./demo.scss";

/**
 * Public Demo Mode overview page allowing visitors to inspect the sample input and launch the interactive demo report.
 */
export default function Demo() {
  return (
    <div className="page-shell">
      <Navbar />

      <main id="main-content" className="demo-page container">
        <div className="demo-banner" role="region" aria-label="Demo mode notice">
          <div className="demo-banner__left">
            <Badge tone="accent">
              <Sparkles size={13} strokeWidth={1.75} aria-hidden="true" />
              Demo Mode
            </Badge>
            <span>
              Exploring an interactive sample report. No account required.
            </span>
          </div>
          <Button to="/register" variant="primary" size="sm">
            Create free account to analyze your own resume
          </Button>
        </div>

        <section className="demo-intro">
          <div className="demo-intro__copy">
            <Badge tone="accent">Interactive Sample Walkthrough</Badge>
            <h1>
              See how Skill Match AI breaks down{" "}
              <span className="gradient-text">{DEMO_REPORT.title}</span>
            </h1>
            <p>
              Explore a realistic sample report for <strong>{DEMO_CONTEXT.company}</strong> (
              {DEMO_CONTEXT.level}) powered by static fixtures. Inspect matched vs. missing skills,
              test interactive Q&amp;A accordions, and check off tasks in the 7-day study roadmap.
            </p>
            <div className="demo-intro__actions">
              <Button to="/demo/report" variant="primary" size="lg">
                Open Full Demo Report
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </Button>
              <Button to="/register" variant="secondary" size="lg">
                Create free account
              </Button>
            </div>
          </div>

          <Card className="demo-snapshot">
            <div className="demo-snapshot__top">
              <div>
                <Badge tone="neutral">{DEMO_CONTEXT.company}</Badge>
                <h2>{DEMO_REPORT.title}</h2>
                <p>{DEMO_CONTEXT.level}</p>
              </div>
              <ScoreRing score={DEMO_REPORT.matchScore} size={96} strokeWidth={8} label="MATCH" />
            </div>

            <div className="demo-snapshot__block">
              <span className="demo-snapshot__label">
                <FileText size={14} strokeWidth={1.75} aria-hidden="true" />
                Sample Candidate Profile
              </span>
              <p>{DEMO_CONTEXT.candidateSummary}</p>
            </div>

            <div className="demo-snapshot__block">
              <span className="demo-snapshot__label">
                <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
                Target Job Snippet
              </span>
              <p>{DEMO_CONTEXT.jobSnippet}</p>
            </div>

            <div className="demo-snapshot__meta">
              <span>{DEMO_REPORT.technicalQuestions.length} technical questions</span>
              <span>{DEMO_REPORT.behavioralQuestions.length} behavioral questions</span>
              <span>{DEMO_REPORT.preparationPlan.length}-day study plan</span>
            </div>
          </Card>
        </section>

        <Card className="demo-privacy-note">
          <ShieldCheck size={20} strokeWidth={1.75} aria-hidden="true" />
          <div>
            <strong>Instant Preview:</strong> Explore a complete sample report right in your browser
            with no account required. When you are ready to analyze your own resume, create a free
            account to get started.
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
