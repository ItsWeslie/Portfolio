import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import { validateCredentials } from "@/services/studio/session.js";

export default function StudioEntry() {
  const { login, busy, message } = useStudioSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [validation, setValidation] = useState("");
  const [dismissed, setDismissed] = useState(false);

  function submit(event) {
    event.preventDefault();
    if (busy) return;
    const error = validateCredentials(email, password);
    setValidation(error);
    if (error) return;
    setDismissed(false);
    const credentials = { email: email.trim(), password };
    setPassword("");
    setVisible(false);
    login(credentials);
  }

  function edit(setter, value) {
    setter(value);
    setValidation("");
    setDismissed(true);
  }

  const notice = validation || (!dismissed ? message : "");
  const success = !validation && notice === "You have signed out.";

  return (
    <Card className="studio-entry studio-login">
      <div className="studio-login-icon"><LockKeyhole aria-hidden="true" size={22} /></div>
      <div className="studio-login-heading">
        <h1 className="studio-entry-title">Welcome back.</h1>
        <p className="text-muted-foreground">Sign in to manage your portfolio.</p>
      </div>
      <form className="studio-login-form" onSubmit={submit} aria-busy={busy}>
        <div className="studio-login-field">
          <label htmlFor="studio-email">Email address</label>
          <Input id="studio-email" name="email" type="email" autoComplete="username"
            autoCapitalize="none" spellCheck={false} maxLength={254} required
            value={email} disabled={busy} onChange={event => edit(setEmail, event.target.value)}
            placeholder="you@example.com" />
        </div>
        <div className="studio-login-field">
          <label htmlFor="studio-password">Password</label>
          <div className="studio-password-field">
            <Input id="studio-password" name="password" type={visible ? "text" : "password"}
              autoComplete="current-password" required maxLength={72} value={password}
              disabled={busy} onChange={event => edit(setPassword, event.target.value)} />
            <Button type="button" variant="ghost" size="icon" disabled={busy}
              aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(value => !value)}>
              {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </Button>
          </div>
        </div>
        {notice && <p className={success ? "studio-notice" : "studio-notice studio-notice-error"}
          role={success ? "status" : "alert"}>{notice}</p>}
        <Button type="submit" disabled={busy} className="studio-sign-in">
          {busy ? <><LoaderCircle aria-hidden="true" className="studio-spinner" /> Signing in…</>
            : <>Sign in <ArrowRight aria-hidden="true" /></>}
        </Button>
      </form>
      <a className="studio-back-link" href="/"><ArrowLeft aria-hidden="true" size={16} /> Back to portfolio</a>
    </Card>
  );
}
