/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router";
import Protected from "./features/auth/components/Protected";
import { RootEntry, RouteFallback } from "./components/RouteShell";

const Landing = lazy(() => import("./features/landing/pages/Landing"));
const CompanyQuestions = lazy(() => import("./features/services/pages/CompanyQuestions"));
const Demo = lazy(() => import("./features/demo/pages/Demo"));
const DemoReport = lazy(() => import("./features/demo/pages/DemoReport"));
const Privacy = lazy(() => import("./features/privacy/pages/Privacy"));
const Login = lazy(() => import("./features/auth/pages/login"));
const Register = lazy(() => import("./features/auth/pages/register"));
const Home = lazy(() => import("./features/interview/pages/Home"));
const Interview = lazy(() => import("./features/interview/pages/interview"));
const ResumeEditorPage = lazy(() => import("./features/resumeEditor/pages/ResumeEditorPage"));
const NotFound = lazy(() => import("./components/NotFound"));

const withSuspense = (element) => <Suspense fallback={<RouteFallback />}>{element}</Suspense>;

export const router = createBrowserRouter([
  {
    path: "/",
    element: withSuspense(
      <RootEntry>
        <Landing />
      </RootEntry>
    ),
  },
  {
    path: "/welcome",
    element: withSuspense(<Landing />),
  },
  {
    path: "/demo",
    element: withSuspense(<Demo />),
  },
  {
    path: "/demo/report",
    element: withSuspense(<DemoReport />),
  },
  {
    path: "/privacy",
    element: withSuspense(<Privacy />),
  },
  {
    path: "/services/company-questions",
    element: withSuspense(<CompanyQuestions />),
  },
  {
    path: "/company-questions",
    element: withSuspense(<CompanyQuestions />),
  },
  {
    path: "/login",
    element: withSuspense(<Login />),
  },
  {
    path: "/register",
    element: withSuspense(<Register />),
  },
  {
    path: "/app",
    element: withSuspense(
      <Protected>
        <Home />
      </Protected>
    ),
  },
  {
    path: "/interview/:interviewId",
    element: withSuspense(
      <Protected>
        <Interview />
      </Protected>
    ),
  },
  {
    path: "/interview/:interviewId/resume",
    element: withSuspense(
      <Protected>
        <ResumeEditorPage />
      </Protected>
    ),
  },
  {
    path: "*",
    element: withSuspense(<NotFound />),
  },
]);
