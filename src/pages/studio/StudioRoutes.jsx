import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import StudioEntry from "@/components/studio/StudioEntry.jsx";
import StudioSessionGate from "@/components/studio/StudioSessionGate.jsx";
import StudioSessionProvider from "@/context/studio/StudioSessionProvider.jsx";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import StudioFrame from "@/layouts/StudioFrame.jsx";
import StudioShell from "@/layouts/StudioShell.jsx";
import StudioDashboard from "./StudioDashboard.jsx";
import StudioMedia from "./StudioMedia.jsx";
import StudioCatalog from "./StudioCatalog.jsx";
import StudioSection from "./StudioSection.jsx";
import { STUDIO_SECTIONS } from "./navigation.js";
import { STUDIO_BASE } from "./routing.js";

function SessionRoutes() {
  const { status, admin } = useStudioSession();
  if (status !== "authenticated" && status !== "guest") return <StudioFrame><StudioSessionGate /></StudioFrame>;
  if (status === "guest") {
    return (
      <StudioFrame>
        <Routes>
          <Route path="/login" element={<StudioEntry />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </StudioFrame>
    );
  }

  return (
    <Routes>
      <Route element={<StudioShell key={admin.email} />}>
        <Route path="/dashboard" element={<StudioDashboard />} />
        <Route path="/media" element={<StudioMedia />} />
        <Route path="/technology-categories" element={<StudioCatalog key="categories" kind="categories" />} />
        <Route path="/technologies" element={<StudioCatalog key="technologies" kind="technologies" />} />
        <Route path="/projects" element={<StudioCatalog key="projects" kind="projects" />} />
        <Route path="/certifications" element={<StudioCatalog key="certifications" kind="certifications" />} />
        <Route path="/experiences" element={<StudioCatalog key="experiences" kind="experiences" />} />
        <Route path="/education" element={<StudioCatalog key="education" kind="education" />} />
        <Route path="/profiles" element={<StudioCatalog key="profiles" kind="profiles" />} />
        <Route path="/social-links" element={<StudioCatalog key="socialLinks" kind="socialLinks" />} />
        {STUDIO_SECTIONS.filter(section => !["/dashboard", "/media", "/technology-categories", "/technologies", "/projects", "/certifications", "/experiences", "/education", "/profiles", "/social-links"].includes(section.path)).map(section => (
          <Route key={section.path} path={section.path} element={<StudioSection section={section} />} />
        ))}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}

export default function StudioRoutes() {
  return (
    <BrowserRouter basename={STUDIO_BASE}>
      <StudioSessionProvider>
        <SessionRoutes />
      </StudioSessionProvider>
    </BrowserRouter>
  );
}
