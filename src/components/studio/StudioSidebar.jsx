import { ArrowUpRight, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import { STUDIO_GROUPS, STUDIO_SECTIONS } from "@/pages/studio/navigation.js";
import StudioIcon from "./StudioIcons.jsx";

export function StudioWordmark() {
  return (
    <div className="studio-sidebar-brand">
      <span className="studio-brand-monogram" aria-hidden="true">W</span>
      <span className="studio-sidebar-wordmark">Weslie <em>Studio</em></span>
    </div>
  );
}

export default function StudioSidebar({ collapsed = false, onNavigate }) {
  const { logout, busy } = useStudioSession();

  return (
    <div className="studio-sidebar-inner">
      <nav className="studio-sidebar-nav" aria-label="Studio navigation">
        {STUDIO_GROUPS.map(group => (
          <div key={group} className="studio-nav-group">
            <p className="studio-nav-group-label">{group}</p>
            {STUDIO_SECTIONS.filter(section => section.group === group).map(section => (
              <NavLink key={section.path} end to={section.path}
                aria-label={section.label} title={collapsed ? section.label : undefined}
                onClick={onNavigate}
                className={({ isActive }) => "studio-nav-link" + (isActive ? " studio-nav-active" : "")}>
                <StudioIcon name={section.icon} size={18} />
                <span className="studio-nav-label">{section.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="studio-sidebar-bottom">
        <a href="/" className="studio-nav-link" aria-label="Back to portfolio" title={collapsed ? "Back to portfolio" : undefined}>
          <ArrowUpRight aria-hidden="true" size={18} /><span className="studio-nav-label">View portfolio</span>
        </a>
        <Button type="button" variant="ghost" disabled={busy} aria-label="Sign out"
          title={collapsed ? "Sign out" : undefined} className="studio-nav-link studio-logout" onClick={logout}>
          <LogOut aria-hidden="true" size={18} /><span className="studio-nav-label">Sign out</span>
        </Button>
      </div>
    </div>
  );
}
