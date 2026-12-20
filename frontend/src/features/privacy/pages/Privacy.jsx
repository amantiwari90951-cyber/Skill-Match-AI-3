import {
  ArrowRight,
  CheckCircle2,
  Cookie,
  Cpu,
  Database,
  FileText,
  Globe,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import Badge from "../../../components/Badge";
import Card from "../../../components/Card";
import Button from "../../../components/Button";
import "../privacy.scss";

const AT_A_GLANCE = [
  {
    icon: FileText,
    label: "Original Resumes",
    value: "Read in memory, never saved to disk",
  },
  {
    icon: Cpu,
    label: "AI Providers",
    value: "Google Gemini or NVIDIA NIM (your choice)",
  },
  {
    icon: Sparkles,
    label: "Demo Mode",
    value: "Runs locally with zero server calls",
  },
  {
    icon: ShieldCheck,
    label: "Session Security",
    value: "1-day cookie + server-side sign-out revocation",
  },
];

const PRIVACY_CARDS = [
  {
    icon: FileText,
    badge: "Never Saved to Disk",
    tone: "success",
    title: "Your uploaded resume file",
    summary:
      "When you upload a PDF or DOCX resume (up to 5 MB), we extract its plain text in temporary server memory and discard the original file right away.",
    bullets: [
      "Your original PDF or Word binary file is never stored on disk.",
      "Tailored A4 PDF resumes are created on demand only when you preview or download.",
    ],
  },
  {
    icon: Sparkles,
    badge: "100% Local in Demo",
    tone: "accent",
    title: "Demo Mode vs. signed-in accounts",
    summary:
      "You can explore the sample report without signing up or sharing any personal details.",
    bullets: [
      "Demo Mode runs purely in your browser using sample fixtures (checklist progress stays in your browser).",
      "No account, cookies, or AI API requests are used until you sign in and run Live Mode.",
    ],
  },
  {
    icon: Cpu,
    badge: "You Choose the Model",
    tone: "accent",
    title: "AI processing (Google Gemini & NVIDIA NIM)",
    summary:
      "Only the text needed for your task (resume text, summary, job description, or selected edit) is sent strictly to the AI model you pick:",
    modelGroups: [
      {
        provider: "Google Gemini",
        models: ["Gemini 4 Hydrogen (Default)"],
      },
      {
        provider: "NVIDIA NIM",
        models: ["Nemotron 3.5 Lightning 30B A3B", "MiniMax M3.1 Flash", "Inkling 2 Mini"],
      },
    ],
  },
  {
    icon: Database,
    badge: "Saved for Your History",
    tone: "neutral",
    title: "What your account saves",
    summary:
      "Signing in lets you revisit past interview plans, resume edits, and study progress across sessions:",
    bullets: [
      "Your extracted resume text, self-description, target job descriptions, match scores, skill gaps, and 7-day study plans.",
      "Resume Editor drafts, styling preferences, and up to 20 saved version snapshots.",
      "Your bookmarked Company Questions and practice status (Not Started, Learning, Practiced, Mastered).",
    ],
  },
  {
    icon: Cookie,
    badge: "1-Day Session",
    tone: "neutral",
    title: "Sign-in cookies & sessions",
    summary:
      "Account sign-in uses a signed session cookie so you stay authenticated as you move through the workspace.",
    bullets: [
      "Session tokens expire automatically after 1 day.",
      "Signing out clears the cookie and revokes that token on the server so it cannot be reused.",
    ],
  },
  {
    icon: Globe,
    badge: "Public Links & Deletion",
    tone: "warning",
    title: "Job links, external sources & deletion",
    summary:
      "Optional job-URL import and Company Question source links follow strict boundaries:",
    bullets: [
      "Job URL import only reads public web pages (up to 2 MB) and never bypasses logins or CAPTCHAs.",
      "Original source links in Company Questions open third-party websites in a new tab.",
      "Self-serve account deletion is not yet in the UI—contact the project maintainer to remove saved data.",
    ],
  },
];

/**
 * Clear, user-friendly Privacy Policy page reflecting actual Google Gemini, NVIDIA NIM,
 * file-handling, storage, cookie, and Demo Mode behavior.
 */
export default function Privacy() {
  return (
    <div className="privacy-page">
      <Navbar />

      <main id="main-content" className="privacy-main">
        <div className="container">
          <header className="privacy-header">
            <Badge tone="accent">Privacy &amp; Data Transparency</Badge>
            <h1>How Skill Match AI handles your data</h1>
            <p>
              Plain-English overview of what happens to your resume, which AI providers process your
              prompts, and what stays saved in your account.
            </p>
          </header>

          <section className="privacy-glance" aria-label="Privacy summary at a glance">
            {AT_A_GLANCE.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="privacy-glance__item">
                  <span className="privacy-glance__icon" aria-hidden="true">
                    <Icon size={17} strokeWidth={1.75} />
                  </span>
                  <div>
                    <strong>{item.label}</strong>
                    <p>{item.value}</p>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="privacy-grid" aria-label="Detailed privacy breakdown">
            {PRIVACY_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.title} className="privacy-card">
                  <div className="privacy-card__top">
                    <span className="privacy-card__icon" aria-hidden="true">
                      <Icon size={19} strokeWidth={1.75} />
                    </span>
                    <Badge tone={card.tone}>{card.badge}</Badge>
                  </div>

                  <h2>{card.title}</h2>
                  <p className="privacy-card__summary">{card.summary}</p>

                  {card.bullets?.length ? (
                    <ul className="privacy-card__list">
                      {card.bullets.map((bullet) => (
                        <li key={bullet}>
                          <CheckCircle2 size={15} strokeWidth={1.85} aria-hidden="true" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {card.modelGroups?.length ? (
                    <div className="privacy-providers">
                      {card.modelGroups.map((group) => (
                        <div key={group.provider} className="privacy-provider-box">
                          <span className="privacy-provider-box__name">{group.provider}</span>
                          <div className="privacy-provider-box__chips">
                            {group.models.map((modelName) => (
                              <span key={modelName} className="privacy-model-chip">
                                {modelName}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </section>

          <section className="privacy-cta-band" aria-label="Next steps">
            <div>
              <h2>Want to explore without sharing any personal data?</h2>
              <p>
                Try the full interactive sample report in Demo Mode—zero sign-up and zero AI server
                calls required.
              </p>
            </div>
            <div className="privacy-actions">
              <Button to="/demo/report" variant="primary">
                Try Demo Mode
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Button>
              <Button to="/welcome" variant="secondary">
                Back to Home
              </Button>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
