import { AlertCircle, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import useStudioSession from "@/hooks/studio/useStudioSession.js";

export default function StudioSessionGate() {
  const { status, message, busy, restore, logout } = useStudioSession();
  const signingOut = status === "signing-out";
  const waiting = status === "checking" || signingOut;
  const failedLogout = status === "logout-failed";

  return (
    <Card className="studio-entry studio-session-gate">
      {waiting ? <LoaderCircle aria-hidden="true" className="studio-spinner size-6 text-primary" />
        : <AlertCircle aria-hidden="true" className="size-6 text-primary" />}
      <h1 className="studio-entry-title">
        {signingOut ? "Signing out…" : waiting ? "Checking your session…" : failedLogout ? "Sign-out incomplete" : "Session unavailable"}
      </h1>
      {waiting ? <p role="status" className="text-muted-foreground">Please wait.</p>
        : <>
          <p role="alert" className="studio-notice studio-notice-error">{message}</p>
          <Button type="button" disabled={busy} onClick={failedLogout ? logout : restore}>
            <RefreshCw aria-hidden="true" /> {failedLogout ? "Retry sign out" : "Retry session check"}
          </Button>
        </>}
      <a className="studio-back-link" href="/">Back to portfolio</a>
    </Card>
  );
}
