import { createStudioClient } from "./client.js";
import { createStudioAuth } from "./auth.js";

export const studioClient = createStudioClient({
  baseUrl: import.meta.env.VITE_STUDIO_API_BASE_URL,
});
export const studioAuth = createStudioAuth(studioClient);
