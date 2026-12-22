import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function StudioEntry() {
  return (
    <Card className="studio-entry">
      <LockKeyhole aria-hidden="true" className="size-6 text-primary" />
      <h1 className="studio-entry-title">Admin access</h1>
      <p className="text-muted-foreground leading-relaxed">
        Sign-in will be available once admin authentication is connected.
      </p>
      <Button asChild variant="outline">
        <a href="/"><ArrowLeft aria-hidden="true" /> Back to portfolio</a>
      </Button>
    </Card>
  );
}
