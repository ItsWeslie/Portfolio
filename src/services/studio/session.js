import { StudioApiError } from "./client.js";

export function isSessionDenied(error) {
  return error instanceof StudioApiError && (error.status === 401 || error.status === 403);
}

export async function restoreSession(auth, signal) {
  let admin;
  try {
    admin = await auth.me(signal);
  } catch (error) {
    if (isSessionDenied(error)) return null;
    throw error;
  }
  return { admin, csrfToken: await auth.csrf(signal) };
}

export async function signIn(auth, credentials, signal) {
  const csrfToken = await auth.csrf(signal);
  await auth.login(credentials, csrfToken, signal);
  // Spring rotates the session and clears the old CSRF token on successful login.
  // Verify the browser actually retained the new session before allowing access.
  let session;
  try {
    session = await restoreSession(auth, signal);
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new StudioApiError(0, "SESSION_VERIFICATION_FAILED", "Unable to verify the new session.");
  }
  if (!session) {
    throw new StudioApiError(401, "SESSION_NOT_ESTABLISHED", "The browser did not establish an admin session.");
  }
  return session;
}

export async function signOut(auth, signal) {
  try {
    // Use a fresh token, including after a session rotation in another tab.
    await auth.logout(await auth.csrf(signal), signal);
  } catch (error) {
    if (!isSessionDenied(error)) throw error;
    // An expired or revoked session can return 401 or 403 on logout.
    // Do not treat an unrelated CSRF rejection as a successful logout.
    try {
      await auth.me(signal);
    } catch (checkError) {
      if (isSessionDenied(checkError)) return;
      throw checkError;
    }
    throw error;
  }
}

export function validateCredentials(email, password) {
  if (typeof email !== "string" || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email.trim())) {
    return "Enter a valid email address.";
  }
  if (typeof password !== "string" || !password.trim()) return "Enter your password.";
  if (new TextEncoder().encode(password).length > 72) return "Password must be at most 72 bytes.";
  return "";
}

export function loginErrorMessage(error) {
  switch (error?.code) {
    case "INVALID_CREDENTIALS": return "Incorrect email or password.";
    case "SESSION_NOT_ESTABLISHED": return "Sign-in could not establish a session. Check your browser cookie and backend settings.";
    case "TOO_MANY_REQUESTS": return "Too many sign-in attempts. Please try again later.";
  }
  if (error?.status === 401) return "Incorrect email or password.";
  if (error?.status === 403) return "Your sign-in request expired or was denied. Please try again.";
  if (error?.status === 429) return "Too many sign-in attempts. Please try again later.";
  if (error?.status === 400) return "Check your email and password and try again.";
  return "Unable to sign in right now. Check your connection and try again.";
}
