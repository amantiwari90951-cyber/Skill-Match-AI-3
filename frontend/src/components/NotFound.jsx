import { Compass } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import EmptyState from "./EmptyState";
import Button from "./Button";

/**
 * Accessible 404 page for unmatched client routes.
 */
export default function NotFound() {
  return (
    <div className="page-shell">
      <Navbar />
      <main id="main-content" className="loading-screen">
        <EmptyState
          icon={Compass}
          title="Page not found"
          description="The page you requested does not exist or may have moved."
          action={
            <div className="empty-actions">
              <Button to="/" variant="primary">
                Back to home
              </Button>
              <Button to="/demo/report" variant="secondary">
                Explore Demo Report
              </Button>
            </div>
          }
        />
      </main>
      <Footer />
    </div>
  );
}
