import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import useStudioOverview from "@/hooks/studio/useStudioOverview.js";
import StudioOverviewCards from "@/components/studio/StudioOverviewCards.jsx";
import StudioRecentRecords from "@/components/studio/StudioRecentRecords.jsx";

export default function StudioDashboard() {
  const { data, refresh, loading, hasError } = useStudioOverview();

  return (
    <div className="studio-overview">
      <div className="studio-page-heading">
        <div>
          <h1>Overview</h1>
          <p>Manage your portfolio content and assets.</p>
        </div>
        <Button type="button" variant="outline" disabled={loading} onClick={refresh}>
          <RefreshCw aria-hidden="true" className={loading ? "studio-spinner" : undefined} />
          Refresh
        </Button>
      </div>
      {hasError && <p className="studio-dashboard-error" role="alert">Some content could not be loaded. Refresh to try again.</p>}
      <StudioOverviewCards data={data} />
      <div className="studio-recent-grid">
        <StudioRecentRecords title="Recent media" data={data.media} path="/media"
          icon="media" empty="No media files uploaded yet." />
        <StudioRecentRecords title="Recent certifications" data={data.certifications} path="/certifications"
          icon="certifications" empty="No certifications added yet." />
      </div>
    </div>
  );
}
