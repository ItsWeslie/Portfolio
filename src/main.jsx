import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import "./index.css";
import App from "./App.jsx";
import { getInitialTheme } from "./hooks/useTheme.js";
import { isStudioPath, prepareStudioDocument } from "./pages/studio/routing.js";

const WavePreview = lazy(() => import("./features/hero/WavePreview.jsx"));
const StudioRoutes = lazy(() => import("./pages/studio/StudioRoutes.jsx"));
const showStudio = isStudioPath(window.location.pathname);
const showWavePreview = !showStudio && new URLSearchParams(window.location.search).get("preview") === "parametric-wave";
document.documentElement.dataset.theme = getInitialTheme();
if (showStudio) {
  prepareStudioDocument(document);
} else if (showWavePreview) {
  document.title = "Parametric Wave Lab | Sam Weslie";
  document.querySelector('meta[name="robots"]')?.setAttribute("content", "noindex, follow");
  document.getElementById("portfolio-structured-data")?.remove();
}

createRoot(document.getElementById("root")).render(
  showStudio ? <Suspense fallback={<p role="status">Loading Studio…</p>}><StudioRoutes /></Suspense>
  : showWavePreview ? <Suspense fallback={<p role="status">Loading sculpture preview…</p>}><WavePreview /></Suspense> : <App />,
);
