import { Navigate, useLocation } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import Logo from "../../../components/Logo";

export default function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="loading-screen" role="status" aria-label="Checking authentication">
        <Logo to="/" />
        <div className="spinner" aria-hidden="true" />
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
          Verifying your session...
        </p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
