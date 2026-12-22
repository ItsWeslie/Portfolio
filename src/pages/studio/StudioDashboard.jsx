import { LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import useStudioSession from "@/hooks/studio/useStudioSession.js";

export default function StudioDashboard() {
  const { admin, logout, busy } = useStudioSession();
  return (
    <Card className="studio-entry studio-dashboard">
      <div className="studio-login-icon"><ShieldCheck aria-hidden="true" size={22} /></div>
      <h1 className="studio-entry-title">Studio dashboard</h1>
      <p className="text-muted-foreground">Signed in as</p>
      <p className="studio-admin-email">{admin.email}</p>
      <Button type="button" variant="outline" disabled={busy} onClick={logout}>
        <LogOut aria-hidden="true" /> Sign out
      </Button>
      <a className="studio-back-link" href="/">Back to portfolio</a>
    </Card>
  );
}
