import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Briefcase, Building2, ChevronDown, LogOut, Menu, Sparkles, X } from "lucide-react";
import Logo from "./Logo";
import Button from "./Button";
import NavDropdown from "./NavDropdown";
import { useAuth } from "../features/hooks/useAuth";

const SERVICES_ITEMS = [
  {
    label: "Company Questions",
    to: "/services/company-questions",
    icon: Building2,
  },
  {
    label: "Workspace",
    to: "/app",
    icon: Briefcase,
  },
];

/**
 * Sticky responsive site navigation bar with mobile drawer and demo/auth actions.
 */
export default function Navbar() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isLandingRoute = location.pathname === "/" || location.pathname === "/welcome";
  const isDemoRoute = location.pathname.startsWith("/demo");
  const isPrivacyRoute = location.pathname === "/privacy";
  const isWorkspaceRoute = location.pathname === "/app" || location.pathname.startsWith("/interview");

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setMobileServicesOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleAnchorClick = (event, hash) => {
    setMobileOpen(false);
    if (isLandingRoute) {
      const target = document.getElementById(hash);
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  const handleSignOut = async () => {
    setMobileOpen(false);
    setMobileServicesOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <header className="site-nav-wrap">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <nav className="site-nav container" aria-label="Main navigation">
        <Logo to={user ? "/app" : "/"} />

        <div className="site-nav__links">
          <Link
            to="/welcome#features"
            className="site-nav__link"
            onClick={(e) => handleAnchorClick(e, "features")}
          >
            Features
          </Link>
          <NavDropdown label="Services" items={SERVICES_ITEMS} />
          <Link
            to="/welcome#how-it-works"
            className="site-nav__link"
            onClick={(e) => handleAnchorClick(e, "how-it-works")}
          >
            How it works
          </Link>
          <Link
            to="/demo/report"
            className={`site-nav__link ${location.pathname === "/demo/report" ? "site-nav__link--active" : ""}`}
          >
            Sample report
          </Link>
          <Link
            to="/privacy"
            className={`site-nav__link ${isPrivacyRoute ? "site-nav__link--active" : ""}`}
          >
            Privacy
          </Link>
        </div>

        <div className="site-nav__actions">
          <Link to="/demo" className={`demo-pill ${isDemoRoute ? "demo-pill--active" : ""}`}>
            <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
            Demo Mode
          </Link>

          {user ? (
            <>
              <Link
                to="/app"
                className={`site-nav__link ${isWorkspaceRoute ? "site-nav__link--active" : ""}`}
              >
                Workspace
              </Link>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" className="site-nav__link">
                Sign in
              </Link>
              <Button to="/register" variant="primary" size="sm">
                Get started
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="site-nav__burger"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
        </button>
      </nav>

      {mobileOpen ? (
        <div id="mobile-nav-drawer" className="mobile-drawer">
          <div className="mobile-drawer__inner container">
            <Link
              to="/welcome#features"
              className="mobile-drawer__link"
              onClick={(e) => handleAnchorClick(e, "features")}
            >
              Features
            </Link>

            <div className="mobile-drawer__group">
              <button
                type="button"
                className="mobile-drawer__link mobile-drawer__toggle"
                aria-expanded={mobileServicesOpen}
                aria-controls="mobile-services-submenu"
                onClick={() => setMobileServicesOpen((prev) => !prev)}
              >
                <span>Services</span>
                <ChevronDown
                  size={16}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className={`nav-dropdown__chevron ${
                    mobileServicesOpen ? "nav-dropdown__chevron--open" : ""
                  }`}
                />
              </button>

              {mobileServicesOpen ? (
                <div id="mobile-services-submenu" className="mobile-drawer__sublinks">
                  {SERVICES_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="mobile-drawer__link mobile-drawer__sublink"
                        onClick={() => {
                          setMobileOpen(false);
                          setMobileServicesOpen(false);
                        }}
                      >
                        <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <Link
              to="/welcome#how-it-works"
              className="mobile-drawer__link"
              onClick={(e) => handleAnchorClick(e, "how-it-works")}
            >
              How it works
            </Link>
            <Link
              to="/demo/report"
              className="mobile-drawer__link"
              onClick={() => setMobileOpen(false)}
            >
              Sample report
            </Link>
            <Link
              to="/privacy"
              className="mobile-drawer__link"
              onClick={() => setMobileOpen(false)}
            >
              Privacy
            </Link>

            <div className="mobile-drawer__actions">
              <Link to="/demo" className="demo-pill" onClick={() => setMobileOpen(false)}>
                <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
                Explore Demo Mode
              </Link>

              {user ? (
                <>
                  <Button
                    to="/app"
                    variant="primary"
                    block
                    onClick={() => setMobileOpen(false)}
                  >
                    Open Workspace
                  </Button>
                  <Button variant="ghost" block onClick={handleSignOut}>
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    to="/register"
                    variant="primary"
                    block
                    onClick={() => setMobileOpen(false)}
                  >
                    Get started
                  </Button>
                  <Button
                    to="/login"
                    variant="secondary"
                    block
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign in
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
