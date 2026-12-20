import { useState } from "react";
import { AlertCircle, ArrowLeft, Brain, Eye, EyeOff } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import "../auth.form.scss";
import { useAuth } from "../../hooks/useAuth";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import Button from "../../../components/Button";

export default function Login() {
  const { user, loading, handleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!loading && user) {
    const destination = location.state?.from?.pathname || "/app";
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (!email.trim() || !email.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await handleLogin({ email: email.trim(), password });

      if (response?.user) {
        const destination = location.state?.from?.pathname || "/app";
        navigate(destination, { replace: true });
        return;
      }

      setErrorMessage(response?.message || "Unable to log in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Navbar />

      <main id="main-content" className="auth-main">
        <Link to="/" className="auth-page__back">
          <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
          Back to landing page
        </Link>

        <div className="auth-shell">
          <div className="auth-brand">
            <span className="auth-brand__badge" aria-hidden="true">
              <Brain size={20} strokeWidth={1.9} />
            </span>
            <h1>Welcome back</h1>
            <p>Sign in to analyze resumes and revisit your saved interview plans.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="input-group">
              <label htmlFor="email">Email</label>
              <input
                value={email}
                onChange={(event) => {
                  setErrorMessage("");
                  setEmail(event.target.value);
                }}
                type="email"
                id="email"
                name="email"
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={Boolean(errorMessage && !email.includes("@"))}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrap">
                <input
                  value={password}
                  onChange={(event) => {
                    setErrorMessage("");
                    setPassword(event.target.value);
                  }}
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? (
                    <EyeOff size={18} strokeWidth={1.75} />
                  ) : (
                    <Eye size={18} strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            {errorMessage ? (
              <p className="auth-error" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMessage}</span>
              </p>
            ) : null}

            <Button type="submit" variant="primary" block disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <p className="auth-footer">
            Don&apos;t have an account? <Link to="/register">Create one</Link> &middot;{" "}
            <Link to="/demo">Try Demo Mode</Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
