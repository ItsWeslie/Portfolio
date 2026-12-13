import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import "./index.css";
import App from "./App.jsx";
import { getInitialTheme } from "./hooks/useTheme.js";

const WavePreview = lazy(() => import("./features/hero/WavePreview.jsx"));
const showWavePreview = new URLSearchParams(window.location.search).get("preview") === "parametric-wave";
document.documentElement.dataset.theme = getInitialTheme();

createRoot(document.getElementById("root")).render(
  showWavePreview ? <Suspense fallback={<p role="status">Loading sculpture preview…</p>}><WavePreview /></Suspense> : <App />,
);
