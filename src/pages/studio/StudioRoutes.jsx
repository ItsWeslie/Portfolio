import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import StudioEntry from "@/components/studio/StudioEntry.jsx";
import StudioSessionGate from "@/components/studio/StudioSessionGate.jsx";
import StudioSessionProvider from "@/context/studio/StudioSessionProvider.jsx";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import StudioFrame from "@/layouts/StudioFrame.jsx";
import StudioDashboard from "./StudioDashboard.jsx";
import { STUDIO_BASE } from "./routing.js";

function SessionRoutes() {
  const { status } = useStudioSession();
  if (status !== "authenticated" && status !== "guest") return <StudioSessionGate />;
  const authenticated = status === "authenticated";
  return (
    <Routes>
      <Route path="/login" element={authenticated ? <Navigate to="/dashboard" replace /> : <StudioEntry />} />
      <Route path="/dashboard" element={authenticated ? <StudioDashboard /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={authenticated ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}

export default function StudioRoutes() {
  return (
    <BrowserRouter basename={STUDIO_BASE}>
      <StudioSessionProvider>
        <StudioFrame>
          <SessionRoutes />
        </StudioFrame>
      </StudioSessionProvider>
    </BrowserRouter>
  );
}
