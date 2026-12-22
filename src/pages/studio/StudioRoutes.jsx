import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import StudioEntry from "@/components/studio/StudioEntry.jsx";
import StudioFrame from "@/layouts/StudioFrame.jsx";
import { STUDIO_BASE } from "./routing.js";

export default function StudioRoutes() {
  return (
    <BrowserRouter basename={STUDIO_BASE}>
      <StudioFrame>
        <Routes>
          <Route path="/login" element={<StudioEntry />} />
          {/* Management routes stay unavailable until the verified admin session guard is added. */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </StudioFrame>
    </BrowserRouter>
  );
}
