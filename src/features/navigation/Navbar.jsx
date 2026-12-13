import { Moon, Sun, Sparkles, Menu, X, Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import profile from "/src/assets/logo.png";
import useTheme from "../../hooks/useTheme";

const navigationItems = ["Home", "About", "Projects", "Stack", "Education", "Certifications", "Contact"];

function getActiveSection(sections, threshold, atBottom) {
  if (!sections.length) return "home";
  if (atBottom) return sections[sections.length - 1].id;
  let active = sections[0].id;
  for (const section of sections) {
    if (section.top <= threshold) active = section.id;
    else break;
  }
  return active;
}

export default function Navbar() {
  const [theme, setTheme] = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const navRef = useRef(null);
  const menuToggleRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const sections = navigationItems.map((item) => document.getElementById(item.toLowerCase()))
        .filter(Boolean)
        .map((section) => ({ id: section.id, top: section.getBoundingClientRect().top }));
      const threshold = (navRef.current?.getBoundingClientRect().bottom ?? 80) + 32;
      const root = document.documentElement;
      const atBottom = root.scrollHeight > window.innerHeight + 2 &&
        window.scrollY + window.innerHeight >= root.scrollHeight - 3;
      setActiveSection(getActiveSection(sections, threshold, atBottom));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    if (observer && document.body) observer.observe(document.body);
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
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };
    const onPointerDown = (event) => {
      if (!navRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 1121px)");
    const onBreakpoint = (event) => { if (event.matches) setMenuOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      desktop.removeEventListener("change", onBreakpoint);
    };
  }, [menuOpen]);

  const openWesMind = () => {
    setMenuOpen(false);
    window.dispatchEvent(new Event("open-wesmind"));
  };

  return (
    <header className="sw-nav glass" ref={navRef}>
      <a className="sw-brand" href="#home" aria-label="Sam Weslie Prabhakaran — Home" onClick={() => setMenuOpen(false)}>
        <img src={profile} alt="" className="sw-brand-logo" />
        <b>Sam Weslie Prabhakaran</b>
      </a>

      <nav className="sw-desktop-nav" aria-label="Main navigation">
        {navigationItems.map((item) => (
          <a key={item} href={`#${item.toLowerCase()}`}
            aria-current={activeSection === item.toLowerCase() ? "location" : undefined}>
            {item}
          </a>
        ))}
      </nav>

      <div className="sw-nav-actions">
        <button type="button" className="wes-nav-button" onClick={openWesMind}
          aria-label="Open WesMind" aria-haspopup="dialog" aria-controls="wesmind-dialog">
          <span className="wes-nav-mark" aria-hidden="true">
            <b>W</b>
            <Sparkles />
          </span>
          <span>WesMind</span>
        </button>
        <button type="button" className="theme-toggle"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          <motion.span layout={!reduceMotion}
            transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 28 }}>
            {theme === "dark" ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
          </motion.span>
        </button>
        <a className="sw-btn compact sw-nav-resume" href="/Sam_Resume.pdf" download>Resume</a>
        <button ref={menuToggleRef} className="sw-mobile-menu-toggle" type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen} aria-controls="sw-mobile-menu"
          onClick={() => setMenuOpen((previous) => !previous)}>
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>

      <nav id="sw-mobile-menu" className="sw-mobile-menu" aria-label="Mobile navigation" hidden={!menuOpen}>
        {navigationItems.map((item) => (
          <a key={item} href={`#${item.toLowerCase()}`}
            aria-current={activeSection === item.toLowerCase() ? "location" : undefined}
            onClick={() => setMenuOpen(false)}>
            {item}
          </a>
        ))}
        <a href="/Sam_Resume.pdf" download onClick={() => setMenuOpen(false)}>
          <Download size={16} aria-hidden="true" /> Download resume
        </a>
      </nav>
    </header>
  );
}
