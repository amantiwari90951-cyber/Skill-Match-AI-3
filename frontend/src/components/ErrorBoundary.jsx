import { Component } from "react";
import { AlertTriangle } from "lucide-react";

/**
 * Top-level error boundary to prevent unhandled runtime crashes from blanking the UI.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "An unexpected error occurred.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="loading-screen">
          <div className="empty-panel" role="alert">
            <div className="empty-panel__icon" aria-hidden="true">
              <AlertTriangle size={24} strokeWidth={1.75} />
            </div>
            <h1 className="empty-panel__title">Something went wrong</h1>
            <p className="empty-panel__desc">{this.state.message}</p>
            <div className="empty-panel__action">
              <button
                type="button"
                className="button button--primary"
                onClick={() => window.location.assign("/")}
              >
                Reload application
              </button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
