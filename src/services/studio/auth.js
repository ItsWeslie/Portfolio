import { StudioApiError } from "./client.js";

function admin(data) {
  if (typeof data?.email !== "string" || !data.email.trim() || data.role !== "ADMIN") {
    throw new StudioApiError(200, "INVALID_RESPONSE", "The Studio API returned an invalid admin session.");
  }
  return { email: data.email, role: data.role };
}

export function createStudioAuth(client) {
  return {
    async csrf(signal) {
      const data = await client.request("/auth/csrf", { signal });
      if (data?.headerName !== "X-CSRF-TOKEN" || typeof data.token !== "string" || !data.token.trim()) {
        throw new StudioApiError(200, "INVALID_RESPONSE", "The Studio API returned an invalid CSRF token.");
      }
      return data.token;
    },
    async login({ email, password }, csrfToken, signal) {
      return admin(await client.request("/auth/login", {
        method: "POST", body: { email, password }, csrfToken, signal,
      }));
    },
    async me(signal) {
      return admin(await client.request("/auth/me", { signal }));
    },
    async logout(csrfToken, signal) {
      const result = await client.request("/auth/logout", { method: "POST", csrfToken, signal });
      if (result !== null) throw new StudioApiError(200, "INVALID_RESPONSE", "The Studio API returned an unexpected logout response.");
      return result;
    },
  };
}
