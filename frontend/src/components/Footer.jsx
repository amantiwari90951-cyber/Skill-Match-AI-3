import { Link } from "react-router";
import Logo from "./Logo";

/**
 * Shared site footer with product links, resources, and accurate stack attribution.
 */
export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Logo to="/welcome" />
            <p>
              Resume match scoring, role-specific interview preparation, and tailored study plans
              built for software engineering candidates.
            </p>
          </div>

          <div className="site-footer__col">
            <h3>Product</h3>
            <ul>
              <li>
                <Link to="/welcome#features">Features</Link>
              </li>
              <li>
                <Link to="/welcome#how-it-works">How it works</Link>
              </li>
              <li>
                <Link to="/demo/report">Sample report</Link>
              </li>
              <li>
                <Link to="/services/company-questions">Company Questions</Link>
              </li>
              <li>
                <Link to="/demo">Demo Mode</Link>
              </li>
            </ul>
          </div>

          <div className="site-footer__col">
            <h3>Resources</h3>
            <ul>
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/demo/report">View Demo Report</Link>
              </li>
              <li>
                <Link to="/login">Sign in</Link>
              </li>
              <li>
                <Link to="/register">Create free account</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <p>&copy; 2026 Skill Match AI &middot; A B.Tech CSBS minor project</p>
          <p>Built with React, Express, MongoDB, Google Gemini &amp; NVIDIA NIM</p>
        </div>
      </div>
    </footer>
  );
}
