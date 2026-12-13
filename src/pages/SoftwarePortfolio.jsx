import "../software-portfolio.css";
import "../certification-vault.css";
import Navbar from "../features/navigation/Navbar";
import HeroSection from "../features/hero/HeroSection";
import AboutSection from "../features/about/AboutSection";
import ProjectsSection from "../features/projects/ProjectsSection";
import TechStackSection from "../features/stack/TechStackSection";
import EducationSection from "../features/education/EducationSection";
import CertificationsSection from "../features/certifications/CertificationsSection";
import WesMindShowcase from "../features/wesmind/WesMindShowcase";
import ContactSection from "../features/contact/ContactSection";
import Footer from "../features/footer/Footer";

export default function SoftwarePortfolio() {
  return (
    <div className="sw-shell">
      <a className="sw-skip-link" href="#main-content" onClick={() => document.getElementById("main-content")?.focus({ preventScroll: true })}>Skip to main content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <HeroSection />
        <AboutSection />
        <ProjectsSection />
        <TechStackSection />
        <EducationSection />
        <CertificationsSection />
        <WesMindShowcase />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
