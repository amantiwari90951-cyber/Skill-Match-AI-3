import { useState } from "react";
import { AlertCircle, ArrowLeft, Brain, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import Button from "../../../components/Button";
import "../auth.form.scss";

export default function Register() {
  const { user, loading, handleRegister } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!loading && user) {
    return <Navigate to="/app" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (username.trim().length < 2) {
      setErrorMessage("Please choose a username (at least 2 characters).");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Password should be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await handleRegister({
        username: username.trim(),
        email: email.trim(),
        password,
      });

      if (response?.user) {
        navigate("/app", { replace: true });
        return;
      }

      setErrorMessage(response?.message || "Unable to create your account. Please try again.");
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
            <h1>Create account</h1>
            <p>Start generating match scores, skill gaps, and tailored resume PDFs.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="input-group">
              <label htmlFor="username">Username</label>
              <input
                value={username}
                onChange={(event) => {
                  setErrorMessage("");
                  setUsername(event.target.value);
                }}
                type="text"
                id="username"
                name="username"
                placeholder="Choose a username"
                autoComplete="username"
                required
              />
            </div>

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
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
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
              <span className={`password-hint ${password.length >= 6 ? "password-hint--valid" : ""}`}>
                {password.length >= 6 ? <CheckCircle2 size={13} strokeWidth={2} aria-hidden="true" /> : null}
                Minimum 6 characters
              </span>
            </div>

            {errorMessage ? (
              <p className="auth-error" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{errorMessage}</span>
              </p>
            ) : null}

            <Button type="submit" variant="primary" block disabled={submitting}>
              {submitting ? "Creating account..." : "Create free account"}
            </Button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link> &middot;{" "}
            <Link to="/demo">Try Demo Mode</Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
