import { useContext } from "react";
import { StudioSessionContext } from "@/context/studio/StudioSessionContext.js";

export default function useStudioSession() {
  const context = useContext(StudioSessionContext);
  if (!context) throw new Error("Studio session provider is missing.");
  return context;
}
