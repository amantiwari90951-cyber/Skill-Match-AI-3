import "../../interview/style/interview.scss";
import { DEMO_REPORT } from "../../demo/demo.data";
import ReportView from "../../interview/components/ReportView";

/**
 * Renders the client-side Demo Mode report through the exact shared ReportView UI.
 */
export default function DemoReport() {
  return <ReportView report={DEMO_REPORT} reportId={DEMO_REPORT._id} isDemo />;
}
