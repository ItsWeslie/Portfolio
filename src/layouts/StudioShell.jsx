import { useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from "lucide-react";
import { Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import useTheme from "@/hooks/useTheme.js";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import StudioSidebar, { StudioWordmark } from "@/components/studio/StudioSidebar.jsx";
import "./studio-shell.css";

const SIDEBAR_PREFERENCE = "weslie-studio-sidebar-collapsed";

function getCollapsed() {
  try { return localStorage.getItem(SIDEBAR_PREFERENCE) === "true"; }
  catch { return false; }
}

export default function StudioShell() {
  const { admin } = useStudioSession();
  const [theme, setTheme] = useTheme();
  const [collapsed, setCollapsed] = useState(getCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const targetTheme = theme === "dark" ? "light" : "dark";

  useEffect(() => {
    try { localStorage.setItem(SIDEBAR_PREFERENCE, String(collapsed)); }
    catch { /* Sidebar remains usable when storage is blocked. */ }
  }, [collapsed]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 900px)");
    const closeOnDesktop = event => { if (event.matches) setMobileOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
      <div className={"studio-shell" + (collapsed ? " studio-shell-collapsed" : "")}>
        <a className="studio-skip-link" href="#studio-main">Skip to content</a>
        <aside className="studio-desktop-sidebar" id="studio-desktop-sidebar">
          <StudioWordmark />
          <StudioSidebar collapsed={collapsed} />
        </aside>
        <div className="studio-workspace">
          <header className="studio-topbar">
            <div className="studio-topbar-leading">
              <Button type="button" variant="ghost" size="icon" className="studio-desktop-toggle"
                onClick={() => setCollapsed(value => !value)}
                aria-controls="studio-desktop-sidebar" aria-expanded={!collapsed}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
                {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
              </Button>
              <Dialog.Trigger asChild>
                <Button type="button" variant="ghost" size="icon" className="studio-mobile-toggle" aria-label="Open navigation">
                  <Menu aria-hidden="true" />
                </Button>
              </Dialog.Trigger>
              <span className="studio-topbar-brand">Weslie <em>Studio</em></span>
            </div>
            <div className="studio-topbar-actions">
              <Button type="button" variant="ghost" size="icon" aria-label={"Switch to " + targetTheme + " theme"}
                onClick={() => setTheme(targetTheme)}>
                {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
              </Button>
              <div className="studio-account" title={admin.email}>
                <span className="studio-account-avatar" aria-hidden="true">{admin.email.charAt(0).toUpperCase()}</span>
                <span className="studio-account-details">
                  <span className="studio-account-email">{admin.email}</span>
                  <span className="studio-account-role">Administrator</span>
                </span>
              </div>
            </div>
          </header>
          <main id="studio-main" tabIndex={-1} className="studio-main">
            <Outlet />
          </main>
        </div>
      </div>

      <Dialog.Portal>
        <Dialog.Overlay className="studio-mobile-overlay" />
        <Dialog.Content className="studio-mobile-drawer" aria-describedby={undefined}>
          <div className="studio-mobile-drawer-header">
            <Dialog.Title className="studio-mobile-title">Weslie <em>Studio</em></Dialog.Title>
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Close navigation"><X aria-hidden="true" /></Button>
            </Dialog.Close>
          </div>
          <StudioSidebar onNavigate={() => setMobileOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
