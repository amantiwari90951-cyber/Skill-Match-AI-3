import { Navigate } from "react-router";
import { useAuth } from "../features/hooks/useAuth";
import Logo from "./Logo";

export function RouteFallback() {
  return (
    <main className="loading-screen" role="status" aria-label="Loading page">
      <Logo to="/" />
      <div className="spinner" aria-hidden="true" />
    </main>
  );
}

export function RootEntry({ children }) {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Navigate to="/app" replace />;
  }

  return children;
}
