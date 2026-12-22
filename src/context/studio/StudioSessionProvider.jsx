import { useCallback, useEffect, useRef, useState } from "react";
import { studioAuth, studioClient } from "@/services/studio/index.js";
import { StudioApiError } from "@/services/studio/client.js";
import { isSessionDenied, restoreSession, signIn, signOut, loginErrorMessage } from "@/services/studio/session.js";
import { StudioSessionContext } from "./StudioSessionContext.js";

const initialState = { status: "checking", admin: null, message: "" };

export default function StudioSessionProvider({ children }) {
  const [state, setState] = useState(initialState);
  const [busy, setBusy] = useState(false);
  const session = useRef(null);
  const operation = useRef(null);

  // Only one authentication operation may run at a time. Cancel it on unmount
  // and bound waiting time even if the backend is unavailable.
  const run = useCallback(async (task, onError) => {
    if (operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    const timer = setTimeout(() => controller.abort(), 15000);
    setBusy(true);
    const current = () => operation.current === controller;
    try {
      await task(controller.signal, current);
    } catch (error) {
      if (current()) onError(error);
    } finally {
      clearTimeout(timer);
      if (current()) {
        operation.current = null;
        setBusy(false);
      }
    }
  }, []);

  const update = useCallback((next, message = "") => {
    session.current = next;
    setState(next
      ? { status: "authenticated", admin: next.admin, message }
      : { status: "guest", admin: null, message });
  }, []);

  const restore = useCallback(() => run(async (signal, current) => {
    const hadSession = Boolean(session.current);
    session.current = null;
    setState(initialState);
    const next = await restoreSession(studioAuth, signal);
    if (current()) update(next, !next && hadSession ? "Your session has expired. Please sign in again." : "");
  }, () => {
    session.current = null;
    setState({ status: "unavailable", admin: null, message: "Unable to check your session. Check the backend connection and try again." });
  }), [run, update]);

  const login = useCallback(credentials => run(async (signal, current) => {
    const next = await signIn(studioAuth, credentials, signal);
    if (current()) update(next);
  }, error => {
    session.current = null;
    if (error?.code === "SESSION_VERIFICATION_FAILED") {
      setState({ status: "unavailable", admin: null, message: "Sign-in could not be verified. Check your session again." });
    } else {
      setState({ status: "guest", admin: null, message: loginErrorMessage(error) });
    }
  }), [run, update]);

  const logout = useCallback(() => run(async (signal, current) => {
    // Lock protected content immediately; only report success after the server
    // confirms logout or confirms that access is already denied.
    session.current = null;
    setState({ status: "signing-out", admin: null, message: "" });
    await signOut(studioAuth, signal);
    if (current()) update(null, "You have signed out.");
  }, () => {
    session.current = null;
    setState({ status: "logout-failed", admin: null, message: "Sign-out could not be confirmed. Your session may still be active. Please retry." });
  }), [run, update]);

  // Recheck on focus and forbidden responses without replaying requests or
  // remounting forms if the same administrator is still authenticated. Returning
  // from a native file chooser must not discard an in-progress selection.
  const recheckSession = useCallback(verified => run(async (signal, current) => {
    const next = await restoreSession(studioAuth, signal);
    if (!current() || session.current !== verified) return;
    if (!next) {
      update(null, "Your session has expired. Please sign in again.");
    } else if (next.admin.email !== verified.admin.email) {
      update(next);
    } else {
      verified.csrfToken = next.csrfToken;
    }
  }, () => {
    if (session.current !== verified) return;
    session.current = null;
    setState({ status: "unavailable", admin: null, message: "Unable to check your session. Check the backend connection and try again." });
  }), [run, update]);

  // Management screens use this protected entry point. Never replay mutations.
  // A 401 ends access immediately; a 403 distinguishes expired sessions from a
  // forbidden resource without creating a revalidation/remount loop.
  const request = useCallback(async (path, options = {}) => {
    const verified = session.current;
    if (!verified) throw new StudioApiError(401, "UNAUTHORIZED", "Admin session required.");
    try {
      const data = await studioClient.request(path, { ...options, csrfToken: verified.csrfToken });
      if (session.current !== verified) throw new StudioApiError(401, "UNAUTHORIZED", "Admin session changed.");
      return data;
    } catch (error) {
      if (isSessionDenied(error) && session.current === verified) {
        if (error.status === 401) update(null, "Your session has expired. Please sign in again.");
        else await recheckSession(verified);
      }
      throw error;
    }
  }, [recheckSession, update]);

  useEffect(() => {
    restore();
    const recheck = () => {
      if (session.current && document.visibilityState === "visible") recheckSession(session.current);
    };
    const restoredPage = event => {
      if (event.persisted && session.current) recheckSession(session.current);
    };
    window.addEventListener("focus", recheck);
    window.addEventListener("pageshow", restoredPage);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      window.removeEventListener("focus", recheck);
      window.removeEventListener("pageshow", restoredPage);
      document.removeEventListener("visibilitychange", recheck);
      const pending = operation.current;
      operation.current = null;
      pending?.abort();
      session.current = null;
    };
  }, [restore, recheckSession]);

  return (
    <StudioSessionContext.Provider value={{ ...state, busy, login, logout, restore, request }}>
      {children}
    </StudioSessionContext.Provider>
  );
}
