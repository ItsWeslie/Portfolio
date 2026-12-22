import { getActiveSection } from "./activeSection";
import { Moon, Sun, Menu, X, Download, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import useTheme from "../../hooks/useTheme";
import { WesMindOrb } from "../wesmind/WesMindShowcase";

const defaultNavigation = ["Home", "About", "Projects", "Stack", "Education", "Certifications", "Contact"];
const experienceNavigation = ["Home", "About", "Projects", "Stack", "Experience", "Education", "Certifications", "Contact"];

export default function Navbar({ resumeUrl, hasExperience = false, profile }) {
  const navigationItems = hasExperience ? experienceNavigation : defaultNavigation;
  const homeLabel = (profile?.fullName || "Sam Weslie Prabhakaran") + " — Home";
  const [theme, setTheme] = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const navRef = useRef(null);
  const menuRef = useRef(null);
  const menuToggleRef = useRef(null);
  const menuDestination = useRef(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 48);
      const sections = navigationItems.map(item => document.getElementById(item.toLowerCase()))
        .filter(Boolean).map(section => ({ id: section.id, top: section.getBoundingClientRect().top }));
      const threshold = (navRef.current?.getBoundingClientRect().bottom ?? 80) + 32;
      const root = document.documentElement;
      const atBottom = root.scrollHeight > window.innerHeight + 2 &&
        window.scrollY + window.innerHeight >= root.scrollHeight - 3;
      setActiveSection(getActiveSection(sections, threshold, atBottom));
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(document.body);
    if (navRef.current) observer?.observe(navRef.current);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    schedule();
    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [navigationItems]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1121px)");
    const onBreakpoint = event => { if (event.matches && menuRef.current?.open) menuRef.current.close(); };
    desktop.addEventListener("change", onBreakpoint);
    return () => desktop.removeEventListener("change", onBreakpoint);
  }, []);

  const closeMenu = () => {
    if (menuRef.current?.open) menuRef.current.close();
    setMenuOpen(false);
  };
  const openMenu = () => {
    menuDestination.current = null;
    if (!menuRef.current?.open) menuRef.current?.showModal();
    setMenuOpen(true);
  };
  const navigateFromMenu = (event) => {
    menuDestination.current = event.currentTarget.hash.slice(1);
    closeMenu();
  };
  const openWesMind = () => {
    if (menuRef.current?.open) menuDestination.current = "wesmind-dialog";
    closeMenu();
    window.dispatchEvent(new Event("open-wesmind"));
  };
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");
  const themeLabel = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  const themeIcon = theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />;

  return (
    <>
      <header className={`sw-nav editorial-nav${scrolled ? " is-scrolled" : ""}`} ref={navRef}>
        <a className="sw-brand" href="#home" aria-label={homeLabel}>
          weslie<span>.</span>
        </a>
        <nav className="sw-desktop-nav" aria-label="Main navigation">
          {navigationItems.map(item => (
            <a key={item} href={`#${item.toLowerCase()}`}
              aria-current={activeSection === item.toLowerCase() ? "location" : undefined}>{item}</a>
          ))}
        </nav>
        <div className="sw-nav-actions">
          <button type="button" className="wes-nav-button" onClick={openWesMind}
            aria-label="Open WesMind" aria-haspopup="dialog" aria-controls="wesmind-dialog">
            <WesMindOrb size="small" />
            <span>WesMind</span>
          </button>
          <button type="button" className="theme-toggle" aria-label={themeLabel} onClick={toggleTheme}>{themeIcon}</button>
          {resumeUrl && <a className="sw-btn compact sw-nav-resume" href={resumeUrl} download>Resume <ArrowUpRight size={13} aria-hidden="true"/></a>}
          <button ref={menuToggleRef} className="sw-mobile-menu-toggle" type="button"
            aria-label="Open navigation menu" aria-expanded={menuOpen} aria-controls="sw-mobile-menu"
            aria-haspopup="dialog" onClick={openMenu}><Menu size={22} aria-hidden="true"/></button>
        </div>
      </header>
      <dialog ref={menuRef} id="sw-mobile-menu" className="sw-mobile-menu"
        aria-labelledby="sw-menu-title" onClose={() => {
          setMenuOpen(false);
          const destination = menuDestination.current;
          menuDestination.current = null;
          if (destination === "wesmind-dialog" || document.querySelector("#wesmind-dialog[open]")) return;
          if (destination) {
            const section = document.getElementById(destination);
            if (section) {
              section.setAttribute("tabindex", "-1");
              section.focus({ preventScroll: true });
              return;
            }
          }
          if (window.matchMedia("(max-width: 1120px)").matches) menuToggleRef.current?.focus({ preventScroll: true });
          else navRef.current?.querySelector(".sw-brand")?.focus({ preventScroll: true });
        }}>
        <div className="editorial-menu-top">
          <a className="sw-brand" href="#home" aria-label={homeLabel} onClick={navigateFromMenu}>weslie<span>.</span></a>
          <div className="sw-nav-actions">
            <button type="button" className="theme-toggle" aria-label={themeLabel} onClick={toggleTheme}>{themeIcon}</button>
            <button type="button" className="sw-mobile-menu-toggle editorial-menu-close" aria-label="Close navigation menu" onClick={closeMenu}><X size={23} aria-hidden="true"/></button>
          </div>
        </div>
        <div className="editorial-menu-content">
          <h2 id="sw-menu-title">Explore / Portfolio</h2>
          <nav aria-label="Mobile navigation">
            {navigationItems.map((item, index) => (
              <a key={item} href={`#${item.toLowerCase()}`} style={{ "--menu-index": index }}
                aria-current={activeSection === item.toLowerCase() ? "location" : undefined} onClick={navigateFromMenu}>
                <span className="editorial-menu-number" aria-hidden="true">{String(index+1).padStart(2,"0")}</span>
                <span>{item}</span><ArrowUpRight size={20} aria-hidden="true"/>
              </a>
            ))}
          </nav>
          <div className="editorial-menu-bottom">
            {resumeUrl && <a href={resumeUrl} download onClick={closeMenu}><Download size={16} aria-hidden="true"/> Download resume</a>}
            <button type="button" onClick={openWesMind} aria-haspopup="dialog" aria-controls="wesmind-dialog"><WesMindOrb size="small" /> Meet WesMind</button>
          </div>
          <p>Where words end, my code begins.</p>
        </div>
      </dialog>
    </>
  );
}
